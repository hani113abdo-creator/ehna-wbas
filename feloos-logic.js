/* منطق لعبة كوتشينة «فلوس» — منطق خالص بدون أي واجهة أو شبكة.
   نفس القواعد متنفّذة في feloos.sql (السيرفر هو المرجع في اللعب أونلاين)، وده الملف بيتختبر بـ feloos-tests.js.
   الورقة = نص من حرفين: الرتبة (A,2..9,T=10,J,Q,K) + النوع (c,d,h,s). */
(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(); else root.FELOOS = factory(); })(this, function () {
  const SUITS = ['c', 'd', 'h', 's'];
  const NORMAL = ['A', '2', '3', '4', '5', '6', '7', '8', '9', 'T'];
  const BUY = { Q: 5, K: 10, J: 20 };          /* عدد الأوراق اللي بيشتريها كل كارت خاص */
  const BUY_ORDER = ['Q', 'K', 'J'];           /* من الأصغر للأكبر */
  const rank = c => c[0];
  const clone = s => JSON.parse(JSON.stringify(s));
  const total = (s, i) => s.pile[i].length + s.sp[i].length;

  /* بيحط كارت شراء في كروت الفلوس: جنب آخر كارت من نفس النوع، ولو مفيش بيتحط في الآخر */
  function putSp(sp, card) {
    let at = -1;
    for (let i = 0; i < sp.length; i++) if (rank(sp[i]) === rank(card)) at = i;
    if (at < 0) sp.push(card); else sp.splice(at + 1, 0, card);
  }

  function shuffle(a, rnd) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

  /* توزيع: كل لاعب ٢ ولد + ٢ بنت + ٢ شايب (ظاهرين على جنب) + ٢٠ ورقة عادية (كومة مقلوبة) */
  function deal(rnd) {
    rnd = rnd || Math.random;
    const normals = shuffle(NORMAL.flatMap(r => SUITS.map(s => r + s)), rnd);
    const st = { pile: [normals.slice(0, 20), normals.slice(20, 40)], sp: [[], []], floor: [], turn: rnd() < .5 ? 0 : 1, status: 'active', loser: null, ver: 0, last: [] };
    for (const r of BUY_ORDER) { const four = shuffle(SUITS.map(s => r + s), rnd); st.sp[0].push(four[0], four[1]); st.sp[1].push(four[2], four[3]); }
    return st;
  }

  /* اختيار كارت الشراء: أصغر كارت خاص عند اللاعب تكفيه الأرض، وإلا أصغر كارت خاص من الخصم */
  function buyPlan(st, i) {
    const held = BUY_ORDER.filter(r => st.sp[i].some(c => rank(c) === r));
    if (!held.length) return null;
    for (const r of held) if (st.floor.length >= BUY[r]) return { rank: r, from: 'floor', n: BUY[r] };
    return { rank: held[0], from: 'opp', n: BUY[held[0]] };
  }

  /* تنفيذ دور واحد للاعب seat. بيرجّع { state, events } أو { error } */
  function move(state, seat) {
    if (state.status !== 'active') return { error: 'game over' };
    if (state.turn !== seat) return { error: 'not your turn' };
    const st = clone(state), me = seat, op = 1 - seat, ev = [];
    if (st.pile[me].length === 0) {                                  /* خلصت الأوراق العادية: لازم أشتري */
      const plan = buyPlan(st, me);
      if (!plan) return { error: 'no cards' };
      const card = st.sp[me].find(c => rank(c) === plan.rank);
      st.sp[me].splice(st.sp[me].indexOf(card), 1);
      let taken, toSp = [];
      if (plan.from === 'floor') {
        taken = st.floor.splice(0, plan.n);                                     /* FIFO: الأقدم الأول */
        toSp = taken.filter(c => BUY[rank(c)]);                                 /* كروت شراء مدفونة اتسحبت: بتروح لكروت الفلوس مش للكومة */
        st.pile[me].push(...taken.filter(c => !BUY[rank(c)]));                  /* العادية أسفل كومتي بترتيب السحب */
        for (const c of toSp) putSp(st.sp[me], c);
      } else {
        taken = st.pile[op].splice(0, Math.min(plan.n, st.pile[op].length));    /* من فوق كومة الخصم (كلها عادية) */
        st.pile[me].push(...taken);
      }
      /* شراء من الخصم: الكارت بيروح لكروت فلوس الخصم (اللي اتشرى منه). شراء من الأرض: بيتدفن أسفل الأرض (أقدم ورقة).
         (لو الشراء خلّص كل رصيد الخصم هو بيخسر فوراً زي الأول، فالكارت بيفضل على الأرض) */
      const toOpp = plan.from === 'opp' && total(st, op) > 0;
      if (toOpp) putSp(st.sp[op], card); else st.floor.unshift(card);
      ev.push({ t: 'buy', seat: me, card, from: plan.from, n: taken.length, cards: plan.from === 'floor' ? taken : null, toSp, to: toOpp ? 'opp' : 'floor' });
      if (total(st, op) === 0) { st.status = 'done'; st.loser = op; st.ver++; st.last = ev; ev.push({ t: 'end', loser: op }); return { state: st, events: ev }; }
      if (st.pile[me].length === 0) {                                           /* كل اللي اتسحب كان كروت شراء: مفيش ورقة عادية أقلبها، الدور بيعدّي */
        st.turn = op; st.ver++; st.last = ev;
        return { state: st, events: ev };
      }
    }
    const played = st.pile[me].shift();                              /* بقلب الورقة اللي فوق (مفيش اختيار) */
    const topBefore = st.floor.length ? st.floor[st.floor.length - 1] : null;
    st.floor.push(played);
    ev.push({ t: 'play', seat: me, card: played });
    if (topBefore && rank(topBefore) === rank(played)) {            /* نفس القيمة: بكسب الأرض كلها */
      const normal = st.floor.filter(c => !BUY[rank(c)]);            /* الأوراق العادية بس */
      const buyCards = st.floor.filter(c => BUY[rank(c)]);           /* كروت الشراء المدفونة (ولد/بنت/شايب) */
      st.pile[me].push(...normal);                                   /* العادية أسفل كومتي بترتيب اللعب */
      for (const c of buyCards) putSp(st.sp[me], c);                 /* كروت الشراء ترجع لكروت الفلوس بتاعتي مش للكومة */
      st.floor = [];
      ev.push({ t: 'win', seat: me, n: normal.length, toSp: buyCards });
    }
    st.turn = op;
    if (total(st, me) === 0) { st.status = 'done'; st.loser = me; ev.push({ t: 'end', loser: me }); }
    else if (total(st, op) === 0) { st.status = 'done'; st.loser = op; ev.push({ t: 'end', loser: op }); }
    st.ver++; st.last = ev;
    return { state: st, events: ev };
  }

  /* النسخة اللي بتتبعت للاعب: من غير أي حاجة سرية (ترتيب الكومتين) */
  function view(st, seat) {
    return { seat, ver: st.ver, turn: st.turn, status: st.status, loser: st.loser, floor: st.floor.slice(),
      me: { pile: st.pile[seat].length, sp: st.sp[seat].slice() }, opp: { pile: st.pile[1 - seat].length, sp: st.sp[1 - seat].length }, last: st.last };
  }

  return { SUITS, NORMAL, BUY, BUY_ORDER, rank, deal, move, view, buyPlan, total };
});
