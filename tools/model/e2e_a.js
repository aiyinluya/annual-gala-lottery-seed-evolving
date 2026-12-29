const log = {};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const q = (id) => document.getElementById(id);
const key = (code, k) => document.dispatchEvent(new KeyboardEvent('keydown', { code: code, key: k || code, bubbles: true }));

const st = Store.getState();
const special = Store.orderedPrizes().slice(-1)[0];
const target = st.employees[60];
Store.saveFixed({ prizeId: special.id, level: special.level, empId: target.id, empName: target.name, lock: true });
await sleep(120);
log.curBefore = q('current-prize-level').textContent.trim();
q('prize-prev').click();
await sleep(400);
log.curAfterPrev = q('current-prize-level').textContent.trim();
log.roundLabel = q('stage-round-label').textContent.trim();
log.dialActive = q('prize-dial-options').querySelector('.is-active') ? q('prize-dial-options').querySelector('.is-active').textContent.trim() : null;
log.cardDesc = q('current-prize-description').textContent.trim();

q('draw-button').click();
await sleep(600);
log.spinning = q('gumball-machine').classList.contains('is-spinning');
log.btnLabelDuring = q('draw-button-label').textContent.trim();
await sleep(1700);
q('draw-button').click();

let waited = 0;
while (q('winner-modal').hidden && waited < 14000) { await sleep(100); waited += 100; }
log.modalWait = waited;
await sleep(500); // 弹窗完全展开后再按 Enter
log.title = q('winner-modal-title').textContent.trim();
log.prizeName = q('winner-prize-name').textContent.trim();
log.prizeDesc = q('winner-prize-description').textContent.trim();
log.cards = [...q('winner-cards').querySelectorAll('.winner-card')].map((c) => c.querySelector('.winner-name').textContent.trim());
log.greeting = q('winner-greeting').textContent.trim();
log.cardsLayout = q('winner-cards').dataset.layout;
log.revealLayout = q('reveal-grid').dataset.layout;
log.revealCount = q('reveal-grid').children.length;
log.stageTicketPrinted = q('stage-ticket').classList.contains('is-printed');
log.winners = st.winners.map((w) => w.empName + '/' + w.level);
log.isTarget = st.winners[0] && st.winners[0].empId === target.id;
log.target = target.name;
log.remainingSpecial = Store.prizeRemaining(special.id);
log.grandClass = q('stage-view').classList.contains('is-grand');
log.prizeImageLoaded = q('winner-prize-image').complete && q('winner-prize-image').naturalWidth > 0;

key('Enter');
await sleep(100);
log.closedByEnter = q('winner-modal').hidden;
log.curAfterClose = q('current-prize-level').textContent.trim();
log.endingHidden = q('ending-message').hidden;
await sleep(140);
key('Space', ' ');
await sleep(120);
log.earlySpaceIgnored = !q('gumball-machine').classList.contains('is-spinning');
await sleep(420);
key('Space', ' ');
await sleep(300);
log.lateSpaceStarts = q('gumball-machine').classList.contains('is-spinning');
log.round2Prize = q('current-prize-level').textContent.trim();
log.round2Size = q('base-round-size').textContent.trim();

await sleep(2100);
q('draw-button').click();
let w2 = 0;
while (q('winner-modal').hidden && w2 < 16000) { await sleep(150); w2 += 150; }
await sleep(300);
log.round2Wait = w2;
log.round2Level = q('winner-prize-level').textContent.trim();
log.round2Cards = q('winner-cards').querySelectorAll('.winner-card').length;
log.round2Layout = q('winner-cards').dataset.layout;
log.round2RevealLayout = q('reveal-grid').dataset.layout;
log.round2Names = [...q('winner-cards').querySelectorAll('.winner-name')].map((c) => c.textContent.trim()).join(',');
log.totalWinners = st.winners.length;
log.eligible = Store.eligibleCount();
log.round2Remaining = q('prize-remaining').textContent.trim();
return JSON.stringify(log);