/* تشغيل: node feloos-tests.js */
const F = require('./feloos-logic.js');
let pass = 0, fail = 0;
const T = (name, fn) => { try { fn(); pass++; console.log('✅', name); } catch (e) { fail++; console.log('❌', name, '—', e.message); } };
const eq = (a, b, m) => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error((m || '') + ' expected ' + JSON.stringify(b) + ' got ' + JSON.stringify(a)); };
const ok = (c, m) => { if (!c) throw new Error(m || 'assertion failed'); };
const mk = o => Object.assign({ pile: [[], []], sp: [[], []], floor: [], turn: 0, status: 'active', loser: null, ver: 0, last: [] }, o);
const rnd = (seed => () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296)(7);

T('توزيع: كل لاعب 20 عادية + 2 ولد + 2 بنت + 2 شايب، والـ52 ورقة كلها مختلفة', () => {
  const s = F.deal(rnd); eq(s.pile[0].length, 20); eq(s.pile[1].length, 20);
  for (const p of [0, 1]) for (const r of ['J', 'Q', 'K']) eq(s.sp[p].filter(c => c[0] === r).length, 2, 'p' + p + r);
  const all = [...s.pile[0], ...s.pile[1], ...s.sp[0], ...s.sp[1]]; eq(all.length, 52); eq(new Set(all).size, 52);
  ok(!s.pile[0].concat(s.pile[1]).some(c => 'JQK'.includes(c[0])), 'الكومة العادية فيها صور');
});
T('لعب ورقتين مختلفتين بالتبادل: الدور بيتبدّل والأرض بتكبر', () => {
  let s = mk({ pile: [['2c', '5d'], ['3h', '9s']], turn: 0 });
  let r = F.move(s, 0); eq(r.state.floor, ['2c']); eq(r.state.turn, 1);
  r = F.move(r.state, 1); eq(r.state.floor, ['2c', '3h']); eq(r.state.turn, 0);
});
T('مطابقة نفس القيمة: بكسب كل أوراق الأرض (بما فيها الورقة اللي لعبتها) وبتنزل أسفل كومتي بترتيب اللعب', () => {
  let s = mk({ pile: [['7c', '4d'], ['7h', '9s']], floor: ['2c', '3h'], turn: 1 });
  s.pile[1] = ['3d', '9s']; const r = F.move(s, 1);
  eq(r.state.floor, []); eq(r.state.pile[1], ['9s', '2c', '3h', '3d']); eq(r.events.find(e => e.t === 'win').n, 3); eq(r.state.turn, 0, 'الدور للخصم بعد الكسب');
});
T('الورقة الأولى على أرض فاضية: بتتحط والدور بيروح للخصم', () => {
  const r = F.move(mk({ pile: [['Ac'], ['2c']], turn: 0 }), 0); eq(r.state.floor, ['Ac']); eq(r.state.turn, 1);
});
const floorN = n => Array.from({ length: n }, (_, i) => ['A', '2', '3', '4', '5', '6', '7', '8', '9', 'T'][i % 10] + 'cdhs'[Math.floor(i / 10) % 4] + (i >= 40 ? '' : ''));
T('شراء 20 ورقة بالولد: بتتسحب أقدم 20 ورقة، والولد بيروح أسفل الأرض', () => {
  const fl = floorN(25).map((c, i) => c); const s = mk({ pile: [[], ['9s', '9d']], sp: [['Jc'], []], floor: fl.slice(), turn: 0 });
  const r = F.move(s, 0), e = r.events[0];
  eq(e.t, 'buy'); eq(e.n, 20); eq(e.from, 'floor'); eq(e.cards, fl.slice(0, 20));
  /* بعد الشراء بلعب أول ورقة من اللي اشتريتها */
  eq(r.state.floor[0], 'Jc', 'الولد أسفل الأرض'); eq(r.state.floor.slice(1, 6), fl.slice(20, 25)); eq(r.state.sp[0], []);
  eq(r.state.pile[0].length, 19); eq(r.events[1].card, fl[0]);
});
T('شراء 5 بالبنت و10 بالشايب', () => {
  let r = F.move(mk({ pile: [[], ['9s']], sp: [['Qc'], []], floor: floorN(12), turn: 0 }), 0); eq(r.events[0].n, 5);
  r = F.move(mk({ pile: [[], ['9s']], sp: [['Kc'], []], floor: floorN(12), turn: 0 }), 0); eq(r.events[0].n, 10);
});
T('ترتيب FIFO: أول ورقة اتلعبت هي أول ورقة تتسحب، ومنها أول ورقة بتتقلب', () => {
  const fl = ['Ah', '2h', '3h', '4h', '5h', '6h', '7h']; const r = F.move(mk({ pile: [[], ['9s']], sp: [['Qc'], []], floor: fl.slice(), turn: 0 }), 0);
  eq(r.events[0].cards, ['Ah', '2h', '3h', '4h', '5h']); eq(r.events[1].card, 'Ah'); eq(r.state.pile[0], ['2h', '3h', '4h', '5h']);
});
T('كارت الشراء بيفضل أسفل الأوراق اللي فاضلت على الأرض ومش بيختفي', () => {
  const r = F.move(mk({ pile: [[], ['9s']], sp: [['Qc'], []], floor: ['Ah', '2h', '3h', '4h', '5h', '6h', '7h'], turn: 0 }), 0);
  eq(r.state.floor[0], 'Qc'); eq(r.state.floor, ['Qc', '6h', '7h', 'Ah']);
});
T('اللي بيكسب الأرض كارت الشراء المدفون بيرجع لكروت الفلوس بتاعته مش للكومة العادية', () => {
  /* الأرض فيها كارت شراء مدفون (Qc) تحتها ورقة 6h؛ الخصم بيلعب 6d فيكسب */
  let s = mk({ pile: [['9s'], ['6d', '8d']], floor: ['Qc', '6h'], turn: 1 });
  const r = F.move(s, 1);
  eq(r.state.pile[1], ['8d', '6h', '6d']); eq(r.state.sp[1], ['Qc']); eq(r.state.floor, []);
  eq(r.events.find(e => e.t === 'win').n, 2, 'n بيعد العادية بس'); eq(r.events.find(e => e.t === 'win').toSp, ['Qc']);
});
T('كارت شراء بتاع الخصم بيروح للكاسب جنب نفس النوع (بنت جنب البنات) ومش بيرجع لصاحبه', () => {
  let s = mk({ pile: [['9s'], ['6d', '8d']], sp: [['Qd'], ['Jc', 'Qh', 'Kc']], floor: ['Qc', '6h'], turn: 1 });
  const r = F.move(s, 1);
  eq(r.state.sp[1], ['Jc', 'Qh', 'Qc', 'Kc']); eq(r.state.sp[0], ['Qd']);
});
T('أكتر من كارت شراء على الأرض: كلهم يرجعوا لكروت الفلوس بتاعة الكاسب، والعادية بس للكومة', () => {
  let s = mk({ pile: [['9s'], ['6d', '8d']], sp: [[], ['Kc']], floor: ['Jc', '4h', 'Qs', '6h'], turn: 1 });
  const r = F.move(s, 1);
  eq(r.state.pile[1], ['8d', '4h', '6h', '6d']); eq(r.state.sp[1], ['Kc', 'Jc', 'Qs']);
  eq(r.events.find(e => e.t === 'win').n, 3);
});
T('شراء من الأرض وبين الأوراق المسحوبة كروت شراء مدفونة: بتروح لكروت الفلوس بتاعة المشتري والعادية بس للكومة', () => {
  const s = mk({ pile: [[], ['9s']], sp: [['Qc'], []], floor: ['Kd', '8c', 'Qh', '2h', '6h', '4h', '3d'], turn: 0 });
  const r = F.move(s, 0), e = r.events[0];
  eq(e.n, 5); eq(e.toSp, ['Kd', 'Qh']);
  eq(r.state.sp[0], ['Kd', 'Qh']); eq(r.state.pile[0], ['2h', '6h']);
  eq(r.state.floor, ['Qc', '4h', '3d', '8c']);
});
T('كل الأوراق المسحوبة كروت شراء: مفيش ورقة عادية تتقلب، الدور بيعدّي من غير ما اللعبة تنكسر', () => {
  const s = mk({ pile: [[], ['9s']], sp: [['Qc'], []], floor: ['Kd', 'Qh', 'Js', 'Kc', 'Qd', '4h'], turn: 0 });
  const r = F.move(s, 0);
  eq(r.state.sp[0], ['Kd', 'Kc', 'Qh', 'Qd', 'Js']); eq(r.state.pile[0], []); eq(r.state.floor, ['Qc', '4h']);
  eq(r.state.turn, 1); eq(r.state.status, 'active'); ok(!r.events.some(e => e.t === 'play'), 'اتلعبت ورقة');
});
T('الشراء من كومة الخصم: كارت الشراء بيروح لكروت فلوس الخصم جنب نفس النوع ومش بينزل على الأرض', () => {
  const p1 = ['Ad', '2d', '3d', '4d', '5d', '6d', '7d', '8d', '9d', 'Td', 'Ah', '2h', '3h', '4h', '5h', '6h', '7h', '8h', '9h', 'Th', 'As', '2s', '3s'];
  const s = mk({ pile: [[], p1], sp: [['Jc'], ['Qh', 'Jd', 'Kc']], floor: ['2c', '3c', '4c'], turn: 0 });
  const r = F.move(s, 0), e = r.events[0];
  eq(e.from, 'opp'); eq(e.to, 'opp'); eq(r.state.sp[0], []); eq(r.state.sp[1], ['Qh', 'Jd', 'Jc', 'Kc']);
  eq(r.state.floor, ['2c', '3c', '4c', 'Ad']); eq(r.state.pile[1].length, 3); eq(r.state.pile[0].length, 19);
});
T('مينفعش الشراء بأكتر من الموجود: الأرض 19 ورقة والولد لوحده → شراء من الخصم', () => {
  const s = mk({ pile: [[], ['1a', '2a', '3a', '4a', '5a', '6a', '7a', '8a', '9a', 'Ta', 'Aa', '2b', '3b', '4b', '5b', '6b', '7b', '8b', '9b', 'Tb', 'Ab', '2d', '3d']], sp: [['Jc'], []], floor: floorN(19), turn: 0 });
  const plan = F.buyPlan(s, 0); eq(plan.from, 'opp'); eq(plan.n, 20);
  const r = F.move(s, 0); eq(r.events[0].from, 'opp'); eq(r.events[0].n, 20); eq(r.state.pile[1].length, 3);
});
T('الأرض 19 ورقة ومعايا ولد وشايب وبنت: بيستخدم البنت (أصغر كارت)', () => {
  const s = mk({ pile: [[], ['9s']], sp: [['Jc', 'Kc', 'Qc'], []], floor: floorN(19), turn: 0 });
  eq(F.buyPlan(s, 0), { rank: 'Q', from: 'floor', n: 5 });
  eq(F.buyPlan(mk({ sp: [['Jc', 'Kc'], []], floor: floorN(19) }), 0), { rank: 'K', from: 'floor', n: 10 });
});
T('الأرض 3 ورقات ومعايا كروت خاصة: بيشتري من كومة الخصم بأصغر كارت (من فوق كومته)', () => {
  const s = mk({ pile: [[], ['1x', '2x', '3x', '4x', '5x', '6x', '7x']], sp: [['Jc', 'Kc'], []], floor: ['Ah', '2h', '3h'], turn: 0 });
  const r = F.move(s, 0); eq(r.events[0].rank || r.events[0].card[0], 'K'); eq(r.events[0].from, 'opp'); eq(r.events[0].n, 7);
});
T('الخسارة: لما يخلص رصيدي (عادي + خاص) أنا اللي بخسر', () => {
  const r = F.move(mk({ pile: [['2c'], ['3c', '4c']], turn: 0, floor: ['5d'] }), 0);
  eq(r.state.status, 'done'); eq(r.state.loser, 0);
});
T('لو فضل عندي كارت خاص بعد آخر ورقة عادية: لسه ما خسرتش', () => {
  const r = F.move(mk({ pile: [['2c'], ['3c', '4c']], sp: [['Qc'], []], turn: 0, floor: ['5d'] }), 0);
  eq(r.state.status, 'active');
});
T('شراء من الخصم بيخلّص كل رصيده: هو اللي بيخسر فوراً', () => {
  const s = mk({ pile: [[], ['1x', '2x']], sp: [['Qc'], []], floor: [], turn: 0 });
  const r = F.move(s, 0); eq(r.state.status, 'done'); eq(r.state.loser, 1);
});
T('منع اللعب خارج الدور وبعد نهاية اللعبة', () => {
  ok(F.move(mk({ pile: [['2c'], ['3c']], turn: 0 }), 1).error);
  ok(F.move(mk({ pile: [['2c'], ['3c']], turn: 0, status: 'done' }), 0).error);
});
T('محاكاة 3000 لعبة عشوائية: 52 ورقة دايماً، مفيش ورقة بتتكرر، والأرض/الكومتين متسقين', () => {
  let ended = 0, capped = 0;
  for (let g = 0; g < 3000; g++) {
    let s = F.deal(rnd), n = 0;
    while (s.status === 'active' && n < 4000) {
      const r = F.move(s, s.turn); ok(!r.error, r.error); s = r.state; n++;
      const all = [...s.pile[0], ...s.pile[1], ...s.sp[0], ...s.sp[1], ...s.floor];
      if (all.length !== 52 || new Set(all).size !== 52) throw new Error('فسدت الأوراق في اللعبة ' + g + ' بعد ' + n + ' حركة');
      if ([...s.pile[0], ...s.pile[1]].some(c => 'JQK'.includes(c[0]))) throw new Error('كارت شراء دخل الكومة العادية في اللعبة ' + g + ' بعد ' + n + ' حركة');
    }
    s.status === 'done' ? ended++ : capped++;
  }
  console.log('   انتهت:', ended, '— وصلت لحد 4000 حركة بدون نتيجة:', capped);
});
console.log(`\nنجح ${pass} — فشل ${fail}`); process.exit(fail ? 1 : 0);
