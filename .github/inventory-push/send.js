'use strict';
/*
 * 家用物品管家：雲端推播發送程式
 * 由 GitHub Actions 每 5 分鐘執行一次：
 *   1. 找出「提醒時間到了、還沒通知過」的物品
 *   2. 對該使用者登錄過的每台裝置發送 Web Push
 *   3. 標記已通知，避免重複發送；失效的裝置自動移除
 *
 * 注意：這個專案是公開的，執行紀錄任何人都看得到，
 * 所以這裡只輸出「數量」，不輸出物品名稱、裝置網址或金鑰。
 */

const SUBJECT = 'https://wangjingwei2002-gif.github.io/my-html-game/inventory/';

function buildPayload(items) {
  const names = items.map(i => String((i && i.name) || '').slice(0, 20)).filter(Boolean);
  const body = names.slice(0, 3).join('、') + (names.length > 3 ? ` 等 ${names.length} 項` : '');
  return { title: '🔔 該買東西了', body: body || '有物品到了提醒時間', tag: 'inv-remind', url: './' };
}

async function run({ db, webpush, nowIso, test, log }) {
  const stats = { users: 0, due: 0, sent: 0, removed: 0, failed: 0 };
  const users = await db.collection('users').listDocuments(); // 含「只有子集合」的使用者
  for (const uref of users) {
    let dueDocs = [];
    if (!test) {
      // remindDue：提醒時間的 UTC 字串，沒有提醒時是空字串；兩個條件都在同一欄位，不需要另外建索引
      const snap = await uref.collection('items')
        .where('remindDue', '>', '')
        .where('remindDue', '<=', nowIso)
        .get();
      dueDocs = snap.docs.filter(d => {
        const x = d.data();
        return !x.remindDone && x.remindDue && x.pushedFor !== x.remindDue;
      });
      if (!dueDocs.length) continue;
    }
    const devSnap = await uref.collection('devices').get();
    if (devSnap.empty) continue;
    const keySnap = await uref.collection('settings').doc('push').get();
    const keys = keySnap.exists ? keySnap.data() : null;
    if (!keys || !keys.publicKey || !keys.privateKey) continue;

    stats.users++;
    stats.due += dueDocs.length;
    const payload = test
      ? { title: '✅ 推播測試成功', body: '家用物品管家的雲端推播已經設定完成', tag: 'inv-test', url: './' }
      : buildPayload(dueDocs.map(d => d.data()));
    const opts = {
      vapidDetails: { subject: SUBJECT, publicKey: keys.publicKey, privateKey: keys.privateKey },
      TTL: 86400,
      urgency: 'high'
    };

    let okAny = false;
    for (const dev of devSnap.docs) {
      const d = dev.data();
      try {
        await webpush.sendNotification({ endpoint: d.endpoint, keys: d.keys }, JSON.stringify(payload), opts);
        stats.sent++;
        okAny = true;
      } catch (e) {
        if (e && (e.statusCode === 404 || e.statusCode === 410)) {
          await dev.ref.delete(); // 這台已取消訂閱或解除安裝
          stats.removed++;
        } else {
          stats.failed++;
          log('發送失敗，狀態碼：' + ((e && e.statusCode) || '未知'));
        }
      }
    }
    // 至少有一台成功才標記為已通知；全部失敗就留到下一輪再試
    if (okAny && !test) {
      await Promise.all(dueDocs.map(d => d.ref.update({ pushedFor: d.data().remindDue })));
    }
  }
  return stats;
}

async function main() {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!raw) {
    console.log('尚未設定 FIREBASE_SERVICE_ACCOUNT（GitHub Secret），本次略過。設定方式請看 inventory/README.md 的「雲端推播」。');
    return;
  }
  let sa;
  try { sa = JSON.parse(raw); } catch (e) {
    console.error('FIREBASE_SERVICE_ACCOUNT 的內容不是有效的 JSON，請重新貼上完整的金鑰檔內容。');
    process.exit(1);
  }
  const admin = require('firebase-admin');
  const webpush = require('web-push');
  admin.initializeApp({ credential: admin.credential.cert(sa) });
  const test = process.env.TEST_PUSH === 'true';
  const stats = await run({ db: admin.firestore(), webpush, nowIso: new Date().toISOString(), test, log: console.log });
  console.log((test ? '[測試模式] ' : '') + '完成：' + JSON.stringify(stats));
}

if (require.main === module) {
  main().catch(e => {
    console.error('執行失敗：' + ((e && e.message) || e));
    process.exit(1);
  });
}

module.exports = { run, buildPayload };
