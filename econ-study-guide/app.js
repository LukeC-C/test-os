{
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const fx=(v,d=2)=>{const r=Math.round(v*10**d)/10**d;return(Object.is(r,-0)?0:r).toLocaleString('en-CA',{maximumFractionDigits:d})};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const arr=(v,e=0.05)=>v>e?'↑':v<-e?'↓':'unchanged';

/* ---------- glossary ---------- */
const GL={
"resources":"Anything used to produce goods and services: natural resources, labour, capital (machines, buildings) and time.",
"scarcity":"Wants are unlimited but resources are limited, so we can't have everything we want.",
"opportunity cost":"The value of the next best alternative you give up when you make a choice.",
"at the margin":"Deciding about one more or one less unit, not all or nothing.",
"cpb":"Consumption possibilities boundary: every combination of goods a person can afford. Points outside it are unaffordable.",
"ppb":"Production possibilities boundary: the maximum combinations of two goods an economy can produce with its resources and technology. Also called the PPF or PPC.",
"efficient":"Producing on the PPB: you can't make more of one good without making less of another. No resources wasted.",
"microeconomics":"The study of individual decision makers (households, firms) and individual markets.",
"macroeconomics":"The study of the whole economy: totals and averages like GDP, unemployment and inflation.",
"mixed economy":"An economy combining free markets, tradition and government intervention. Every real economy is mixed.",
"self-organizing":"Order that emerges from millions of independent voluntary decisions, with no central planner.",
"specialization":"Each person or country focuses on producing a narrow range of things and trades for the rest.",
"money":"Anything widely accepted as payment. It makes trade far easier than swapping goods (barter).",
"command economy":"An economy where a central planner (the government) decides what is produced, how, and for whom.",
"incentives":"Rewards or costs that change behaviour. Higher costs discourage an action; higher benefits encourage it.",
"institutions":"Organizations and rules (banks, courts, contracts, property rights) that let markets work smoothly.",
"factors of production":"The inputs used to make goods and services: land, labour and capital. Households own them.",
"positive statement":"A claim about what is. It can be tested against evidence and shown to be wrong.",
"normative statement":"A claim about what should be. It depends on values, so evidence alone can't settle it.",
"endogenous variables":"Variables explained inside a model: its outputs.",
"exogenous variables":"Variables that come from outside a model and affect it, but aren't explained by it: its inputs.",
"testable prediction":"A prediction that evidence could prove false.",
"correlation":"Two variables tend to move together. That alone doesn't show one causes the other.",
"causation":"A change in one variable actually brings about a change in another.",
"index number":"A value expressed relative to a base period that is set to 100. Index = value ÷ base value × 100.",
"time-series data":"Observations of one variable at different points in time, e.g. GDP each year.",
"cross-sectional data":"Observations of many units at one point in time, e.g. unemployment by province this year.",
"scatter diagram":"A graph of dots, each pairing the values of two variables, used to spot a relationship.",
"slope":"Rise over run: the change in Y divided by the change in X.",
"marginal response":"How much one variable changes when another changes by one unit. Shown by the slope.",
"medium of exchange":"Something people accept in exchange for goods and services. Avoids the hassle of barter.",
"unit of account":"A common yardstick for measuring prices, values and debts.",
"store of value":"A way to hold purchasing power from today until later.",
"commodity money":"Money that also has other uses, like gold or silver coins (jewellery, electronics).",
"gresham's law":"'Bad money drives out good': people hoard full-value coins and spend debased ones, so only debased coins circulate.",
"fiat money":"Money declared legal tender by the government, with little or no value of its own. Today's notes and deposits.",
"central bank":"The bank for banks and the government, which also controls the money supply. In Canada: the Bank of Canada.",
"lender of last resort":"The central bank's promise to lend to commercial banks in a crisis, keeping the banking system stable.",
"reserves":"Cash a bank keeps on hand (in the vault or on deposit at the Bank of Canada) to meet withdrawals.",
"target reserve ratio":"The share of deposits a bank wants to hold as reserves.",
"excess reserves":"Reserves above the target ratio. Banks lend these out.",
"balance sheet":"A list of what a firm owns (assets) and owes (liabilities), plus owners' equity. Assets = liabilities + capital.",
"fractional reserve system":"Banks hold only a fraction of deposits as reserves and lend the rest, which creates new deposits.",
"money multiplier":"How many dollars of new deposits each new dollar of reserves creates: 1 ÷ reserve ratio (or 1 ÷ (v + c) with a cash drain).",
"cash drain":"Money the public keeps as cash instead of re-depositing it. It shrinks each round of lending.",
"near money":"An asset that stores value and converts easily into money, but isn't used to pay directly (e.g. term deposits).",
"money substitute":"Something used to pay that isn't a store of value, e.g. a credit card (it's really a short-term loan).",
"ceteris paribus":"Latin for 'other things being equal': change one variable, hold every other one constant.",
"bond":"A promise to make one or more fixed payments on set future dates. Buying a bond = lending money.",
"present value":"What a future payment is worth today: divide by (1 + i) for each year you wait.",
"time value of money":"A dollar today is worth more than a dollar later, because today's dollar can earn interest.",
"yield":"The interest rate a bond earns at its current market price. Yield up = bond price down.",
"transactions demand":"Money held to pay for everyday purchases.",
"precautionary demand":"Money held just in case of unexpected spending.",
"speculative demand":"Money held to avoid losses if bond prices fall (interest rates rise).",
"money demand":"How much wealth people want to hold as money. Falls when i rises; rises with real GDP and the price level.",
"liquidity preference":"Another name for the money demand function.",
"monetary equilibrium":"The interest rate where the quantity of money demanded equals the money supply.",
"transmission mechanism":"The chain from money to the real economy: money supply → interest rates → investment → AE → AD → GDP and prices.",
"aggregate expenditure":"AE: total desired spending in the economy: consumption + investment + government purchases + net exports.",
"aggregate demand":"AD: the curve showing equilibrium real GDP at each price level. Slopes down.",
"depreciation":"Here: the Canadian dollar losing value against other currencies. The exchange rate (C$ per foreign unit) rises.",
"appreciation":"The Canadian dollar gaining value against other currencies. The exchange rate (C$ per foreign unit) falls.",
"net exports":"Exports minus imports (NX).",
"inflationary gap":"Real GDP above potential (Y > Y*). Labour is scarce, so wages and prices get pushed up.",
"recessionary gap":"Real GDP below potential (Y < Y*). Labour is in surplus, so wages are pushed down (slowly).",
"potential output":"Y*: the GDP the economy produces when all factors are fully employed (at the NAIRU).",
"real wage":"The wage adjusted for prices: what your paycheque can actually buy.",
"nairu":"Non-accelerating inflation rate of unemployment (u*): unemployment when Y = Y*. Only frictional + structural. Also called the natural rate.",
"frictional unemployment":"Short-term unemployment from normal turnover: people between jobs or just entering the labour force.",
"structural unemployment":"Unemployment from a mismatch between workers' skills, industry or location and the jobs available.",
"backward-looking expectations":"Expecting future inflation based on past inflation.",
"forward-looking expectations":"Expectations based on all available information about the future, including announced policy.",
"rational expectations":"Forward-looking expectations that use all available information and aren't systematically wrong.",
"sras":"The short-run aggregate supply curve: what firms produce at each price level with wages fixed. Wage rises shift it up.",
"monetary validation":"The central bank increasing the money supply so AD keeps pace with rising costs, letting inflation continue.",
"demand-pull inflation":"Inflation caused by AD rising faster than output can expand (an inflationary gap).",
"cost-push inflation":"Inflation caused by rising costs, like wages or oil, shifting AS up.",
"stagflation":"Rising prices and falling output (higher unemployment) at the same time.",
"asymmetry":"Wages rise quickly when labour is scarce but fall slowly when it's in surplus.",
"phillips curve":"A curve linking inflation (or wage growth) to unemployment: lower unemployment goes with higher inflation in the short run.",
"expectations-augmented phillips curve":"A short-run Phillips curve drawn for one expected inflation rate. Higher expectations shift it up; in the long run it's vertical at the NAIRU.",
"disinflation":"A fall in the rate of inflation. Prices still rise, just more slowly. Not the same as deflation.",
"sacrifice ratio":"Cumulative lost GDP (% of potential) ÷ the drop in inflation (percentage points). The cost of disinflation.",
"discouraged workers":"People who want a job but have stopped looking, so they aren't counted as unemployed.",
"underemployed":"People working part-time who want full-time work, or working below their skill level.",
"involuntary unemployment":"People willing to work at the going wage who can't find a job.",
"marginal product of labour":"The extra output from hiring one more worker.",
"cyclical unemployment":"Unemployment caused by output gaps (Y ≠ Y*). Positive in recessions, negative in booms.",
"hysteresis":"When a recession's effects persist: high unemployment today raises the NAIRU tomorrow.",
"insiders":"Currently employed (often unionized) workers who bargain over wages.",
"outsiders":"Unemployed workers kept out of jobs, so their unemployment doesn't push wages down.",
"employment insurance":"EI: payments to eligible unemployed workers while they look for work.",
"search unemployment":"Unemployment while people take time to look for a better job. Generous benefits can lengthen it.",
"debt-service payments":"Interest the government pays on its existing debt (i × D).",
"budget deficit":"Government spending (including interest) minus net tax revenue in a year. It adds to the debt.",
"primary deficit":"Program spending minus net taxes, leaving out interest on the debt: G − Tn.",
"cad":"Cyclically adjusted deficit: the deficit there would be if GDP were at potential. Measures the stance of fiscal policy.",
"ricardian equivalence":"The theory that people save to offset government borrowing (they foresee future taxes), so deficits don't change national saving.",
"crowding out":"Government borrowing pushes up interest rates, reducing private investment (or net exports, in an open economy).",
"monetize the debt":"The central bank buying government bonds with newly created money: in effect printing money to pay for deficits.",
"automatic stabilizers":"Taxes and transfers that change on their own with the business cycle, cushioning swings in spending.",
"quantity demanded":"How much of a good buyers want to buy at a given price over a period of time.",
"law of demand":"The higher the price, the lower the quantity demanded, other things equal.",
"normal goods":"Goods you buy more of when your income rises.",
"inferior goods":"Goods you buy less of when your income rises (you trade up).",
"substitute":"A good used instead of another (coffee and tea). One's price rises → demand for the other rises.",
"complement":"A good used together with another (computers and software). One's price rises → demand for the other falls.",
"demand curve":"A graph of quantity demanded at each price, holding everything else constant.",
"competitive market":"Many buyers and sellers of similar products; none can affect the price on their own.",
"equilibrium":"Where quantity demanded equals quantity supplied, so there's no pressure for the price to change.",
"market-clearing price":"The equilibrium price: everything offered for sale finds a buyer.",
"surplus":"Excess supply: quantity supplied is greater than quantity demanded, because the price is above equilibrium.",
"shortage":"Excess demand: quantity demanded is greater than quantity supplied, because the price is below equilibrium.",
"absolute price":"The money price of a good.",
"relative price":"The price of one good divided by another: what it costs in terms of other goods.",
"economic interdependence":"Specializing in producing something and trading with others for what you need.",
"autarky":"No trade at all: a person or country consumes only what it produces itself.",
"absolute advantage":"Being able to produce a good using fewer resources (higher productivity) than someone else.",
"comparative advantage":"Being able to produce a good at a lower opportunity cost than someone else. This drives gains from trade.",
"gains from exchange":"Gains from trading at world prices, even without changing what you produce.",
"gains from specialization":"Extra gains from shifting production toward the good with comparative advantage, then trading.",
"economies of scale":"Lower cost per unit as the scale of production grows.",
"learning by doing":"Costs falling as producers gain experience making something.",
"exchange rate":"In this course: Canadian dollars needed to buy one unit of foreign currency (e.g. 1.042 C$ per US$).",
"flexible exchange rate":"An exchange rate left to supply and demand, with no central bank intervention.",
"fixed exchange rate":"An exchange rate the central bank holds at a set level by buying and selling currency.",
"price taker":"A seller too small to affect the market price; it takes the world price as given.",
"elastic":"Demand is elastic if quantity responds strongly to price, so a price rise lowers total spending.",
"bop":"Balance of payments: the record of all of a country's transactions with the rest of the world.",
"current account":"BOP account for trade in goods and services, plus investment income and transfers.",
"capital account":"BOP account for buying and selling assets (stocks, bonds, firms, property) across borders.",
"capital outflow":"Canadians buying foreign assets. Recorded as a debit (−).",
"capital inflow":"Foreigners buying Canadian assets. Recorded as a credit (+).",
"foreign direct investment":"Buying real assets abroad or a controlling stake in a foreign company.",
"portfolio investment":"Buying foreign bonds, or shares without taking control of the company.",
"official financing account":"Records changes in the central bank's reserves of gold, foreign currency and foreign bonds.",
"ppp":"Purchasing power parity: exchange rates adjust so the same goods cost the same everywhere once converted. e = Pc ÷ Pe.",
"arbitrage":"Buying where something is cheap and selling where it's dear, for a riskless profit. It pushes prices together.",
"non-traded goods":"Goods and services that can't easily be traded across borders, like haircuts and housing.",
"terms of trade":"The price of a country's exports relative to the price of its imports."
};
Object.assign(GL,{
"barter":"Trading goods directly for other goods, with no money. It only works if each side happens to want what the other has.",
"traditional economy":"An economy where behaviour follows custom and tradition: people produce and consume much as their parents did.",
"free-market economy":"An economy where households and firms make the decisions through markets, with no government intervention.",
"globalization":"The growing integration of the world's economies through trade, investment and fast, cheap communication.",
"goods vs. services":"Goods are physical things (cars, food). Services are activities done for you (haircuts, teaching). Both satisfy wants.",
"entrepreneurs":"People who organize the factors of production, take on risk, and start or run businesses to earn profits.",
"resource allocation":"How an economy's resources are divided among producing different goods and services.",
"invisible hand":"Adam Smith's idea that people pursuing their own interest in markets end up promoting society's interest, as if guided by an invisible hand.",
"hypothesis":"A testable statement about how variables are related, drawn from a theory.",
"assumptions":"What a theory takes as given (about people's motives or the setting) before reasoning to its predictions.",
"functional relation":"A rule showing how one variable depends on others, e.g. quantity demanded = f(price, income).",
"dependent vs. independent variable":"The dependent variable is the one being explained; the independent variable does the explaining. In Y = f(X), Y depends on X.",
"positive vs. negative relationship":"Positive: two variables move the same way (upward-sloping line). Negative: they move in opposite directions (downward-sloping line).",
"non-linear function":"A relationship whose graph is a curve, so its slope changes from point to point.",
"base period":"The period an index number is compared against. Its value is set to 100.",
"rational behaviour":"The assumption that people make the best choices they can, given their goals and the information they have.",
"statistical analysis":"Using mathematical tools on data to test theories and measure relationships, e.g. to tell causation from correlation.",
"bank run":"Many depositors rushing to withdraw at once because they fear the bank will fail. With fractional reserves, no bank can pay everyone at once.",
"deposit insurance (cdic)":"The Canada Deposit Insurance Corporation guarantees eligible deposits, up to a limit, if a member bank fails. That makes bank runs less likely.",
"clearing house":"The system where banks settle the cheques and payments drawn on each other, so only the net amounts change hands.",
"token money":"Coins whose metal is worth far less than their face value, like today's coins.",
"convertible currency":"Paper money the issuer promises to swap for gold or silver on demand. Today it can also mean a currency that's freely exchangeable for other currencies.",
"required reserves":"Reserves banks are legally forced to hold. Canada dropped this requirement in the early 1990s; banks now set their own target reserves.",
"liquidity":"How quickly and cheaply an asset can be turned into money without losing value. Cash is the most liquid asset.",
"financial intermediaries":"Institutions such as banks, credit unions and insurers that collect funds from savers and lend them to borrowers.",
"neutrality of money":"In the long run, a change in the money supply changes only the price level, not real GDP or other real variables.",
"short-run vs. long-run effects of monetary policy":"Short run: more money lowers interest rates and raises investment and real GDP. Long run: wages and prices adjust, Y returns to Y*, and only P is higher.",
"interest sensitivity of investment":"How much desired investment changes when the interest rate changes. The more sensitive it is, the more powerful monetary policy is.",
"interest sensitivity of money demand":"How much money demand changes with the interest rate. The less sensitive it is (a steeper MD), the more a money-supply change moves interest rates, and the stronger monetary policy is.",
"liquidity trap":"When interest rates are so low (near zero) that extra money doesn't push them lower, so monetary policy loses its power.",
"perpetuity":"A bond that pays a fixed amount every year forever, with no maturity date. PV = R ÷ i.",
"term to maturity":"Time left until a bond's final payment. Longer-term bond prices swing more when interest rates change.",
"real vs. nominal interest rate":"Nominal: the rate in money terms. Real: nominal minus inflation, the true return in purchasing power.",
"wage-price spiral":"Rising prices lead workers to demand higher wages, which raises costs and prices again, and so on.",
"adaptive expectations":"Backward-looking expectations that adjust gradually toward recent actual inflation.",
"inflation targeting":"A central bank aiming for a stated inflation rate. The Bank of Canada targets 2%, the midpoint of a 1–3% range.",
"core inflation":"Inflation measured without the most volatile prices (like food and energy), to show the underlying trend.",
"deflation":"A falling price level: negative inflation. Not the same as disinflation, which is inflation slowing down.",
"central bank credibility":"How much people believe the central bank will do what it says. A credible bank can bring inflation expectations, and inflation, down with less recession.",
"labour force":"Everyone 15 or older who is either employed or unemployed and actively looking for work.",
"participation rate":"The labour force as a percentage of the working-age population (15 and older).",
"unemployment rate formula":"Unemployment rate = number unemployed ÷ labour force × 100.",
"efficiency wages":"Wages set above the market-clearing level to boost effort and loyalty and cut quitting. Keeps wages above clearing, so some unemployment persists.",
"minimum wages":"A legal floor on wages. Set above the market-clearing wage, it can cause unemployment among low-skilled workers.",
"implicit contracts":"Unwritten understandings that firms keep wages steady through the business cycle and adjust hiring instead. One reason wages are sticky.",
"new classical vs. new keynesian theories":"New classical: wages are flexible and markets clear, so fluctuations come from technology or labour-supply shocks. New Keynesian: wages and prices are sticky, so demand shocks cause involuntary unemployment.",
"national saving":"Total saving in the economy: private saving plus government saving (the budget surplus).",
"government saving":"The government's budget surplus: net tax revenue minus government spending. A deficit is negative government saving.",
"twin deficits":"The idea that a government budget deficit tends to come with a current-account deficit, since CA = (S − I) + (T − G).",
"fiscal consolidation":"A deliberate plan of spending cuts and/or tax increases to shrink deficits and debt.",
"discretionary fiscal policy":"Deliberate changes to government spending or tax rates to stabilize the economy, unlike automatic stabilizers.",
"debt sustainability":"Whether the debt-to-GDP ratio can be held steady or falling over time, rather than growing without limit.",
"demand schedule":"A table listing the quantity demanded at each price.",
"supply schedule":"A table listing the quantity supplied at each price.",
"comparative statics":"Comparing the equilibrium before and after a change, without tracing the path between them.",
"flow vs. stock variables":"A flow is measured per period of time (income per year, quantity demanded per week). A stock is measured at a moment (wealth, the government debt).",
"disequilibrium":"Any situation where quantity demanded doesn't equal quantity supplied, so the price is under pressure to change.",
"law of comparative advantage":"Gains from trade exist whenever opportunity costs differ. Each producer should specialize in what it makes at the lowest opportunity cost.",
"heckscher–ohlin (factor endowment theory)":"Countries have a comparative advantage in goods that use a lot of the factors they have in abundance, e.g. Canada and natural resources.",
"david ricardo":"British economist who set out the theory of comparative advantage in 1817.",
"intra-industry trade":"Countries both exporting and importing products from the same industry, e.g. Canada both exports and imports cars.",
"product differentiation":"Firms making similar but not identical versions of a product (brands, models). One reason intra-industry trade happens.",
"nominal vs. real exchange rate":"Nominal: the rate at which currencies trade. Real: the nominal rate adjusted for price levels, showing how much foreign goods cost relative to Canadian ones.",
"foreign-exchange reserves":"Foreign currencies and assets held by a central bank, used to buy or sell in the foreign-exchange market.",
"balance of trade":"Exports minus imports of goods and services: the trade-account part of the current account.",
"currency union":"Several countries sharing one currency and one central bank, like the euro zone.",
"dollarization":"A country using another country's currency, often the US dollar, as its own.",
"speculative capital flows":"Short-term money moving between countries to profit from expected changes in exchange rates or interest rates."
});
const tip=$('#tip');
const key=el=>(el.dataset.k||el.textContent).toLowerCase().replace(/\s+/g,' ').trim();
function place(el){tip.classList.add('on');const r=el.getBoundingClientRect(),w=tip.offsetWidth,h=tip.offsetHeight;let x=clamp(r.left+r.width/2-w/2,8,innerWidth-w-8),y=r.bottom+8;if(y+h>innerHeight-8)y=r.top-h-8;tip.style.left=x+'px';tip.style.top=Math.max(8,y)+'px'}
function show(el){const d=GL[key(el)];if(!d)return;tip.innerHTML='<b>'+esc(el.textContent)+'</b>'+esc(d);place(el)}
function hide(){tip.classList.remove('on')}
$$('dfn,.chips span').forEach(el=>{el.tabIndex=0;el.addEventListener('mouseenter',()=>show(el));el.addEventListener('mouseleave',()=>{if(document.activeElement!==el)hide()});el.addEventListener('focus',()=>show(el));el.addEventListener('blur',hide)});
addEventListener('scroll',hide,{passive:true});
window.__GL=GL;

/* ---------- plotting ---------- */
function P(svg,o){
 const W=Math.max(svg.clientWidth||svg.parentNode.clientWidth||320,220);
 const H=Math.round(clamp(W*(o.r||.72),200,o.maxH||440));
 svg.setAttribute('viewBox',`0 0 ${W} ${H}`);svg.style.height=H+'px';
 const m={l:o.ml||44,r:o.mr||16,t:18,b:44};
 const[x0,x1]=o.x,[y0,y1]=o.y;
 const X=v=>m.l+(v-x0)/(x1-x0)*(W-m.l-m.r),Y=v=>H-m.b-(v-y0)/(y1-y0)*(H-m.t-m.b);
 const n=v=>v.toFixed(1);
 let s=`<path class="ax" d="M${m.l},${m.t-8}V${H-m.b}H${W-m.r+6}"/>`;
 if(y0<0&&y1>0)s+=`<path class="zl" d="M${m.l},${n(Y(0))}H${W-m.r}"/>`;
 if(o.xl)s+=`<text class="axl" x="${W-m.r}" y="${H-m.b+34}" text-anchor="end">${o.xl}</text>`;
 if(o.yl)s+=`<text class="axl" transform="translate(14,${m.t}) rotate(-90)" text-anchor="end">${o.yl}</text>`;
 const g={W,H,X,Y,m,
  iX:px=>x0+(px-m.l)/(W-m.l-m.r)*(x1-x0),
  iY:py=>y0+(H-m.b-py)/(H-m.t-m.b)*(y1-y0),
  path(p,c){s+=`<path class="${c}" d="M${p.map(q=>n(X(q[0]))+','+n(Y(q[1]))).join('L')}"/>`;return g},
  fn(f,a,b,c,k=80){const p=[];for(let i=0;i<=k;i++){const x=a+(b-a)*i/k;p.push([x,f(x)])}return g.path(p,c)},
  t(x,y,txt,c='',a='start',dx=0,dy=0){s+=`<text x="${n(X(x)+dx)}" y="${n(Y(y)+dy)}" text-anchor="${a}" class="${c}">${txt}</text>`;return g},
  dot(x,y,c='d',r=6){s+=`<circle class="${c}" cx="${n(X(x))}" cy="${n(Y(y))}" r="${r}"/>`;return g},
  guide(x,y,lx,ly){s+=`<path class="gd" d="M${n(X(x))},${n(Y(y))}V${H-m.b}M${n(X(x))},${n(Y(y))}H${m.l}"/>`;if(lx!=null)s+=`<text x="${n(X(x))}" y="${H-m.b+17}" text-anchor="middle" class="tw">${lx}</text>`;if(ly!=null)s+=`<text x="${m.l-6}" y="${n(Y(y)+4)}" text-anchor="end" class="tw">${ly}</text>`;return g},
  xt(vs,f=v=>v){vs.forEach(v=>s+=`<text x="${n(X(v))}" y="${H-m.b+17}" text-anchor="middle">${f(v)}</text>`);return g},
  yt(vs,f=v=>v){vs.forEach(v=>s+=`<text x="${m.l-7}" y="${n(Y(v)+4)}" text-anchor="end">${f(v)}</text>`);return g},
  end(){svg.innerHTML=s}};
 return g;
}
const nice=(lo,hi,k=4)=>{const raw=(hi-lo)/k,p=10**Math.floor(Math.log10(raw)),st=[1,2,2.5,5,10].map(v=>v*p).find(v=>v>=raw);const out=[];for(let v=Math.ceil(lo/st)*st;v<=hi+1e-9;v+=st)out.push(+v.toFixed(6));return out};
function mount(svg,draw){let lw=-1;const ro=new ResizeObserver(()=>{const w=svg.clientWidth;if(w!==lw){lw=w;draw()}});ro.observe(svg);return ro}
function outs(){$$('input[type=range]').forEach(r=>{const o=r.parentNode.querySelector('output');if(o)o.textContent=(r.dataset.p||'')+r.value+(r.dataset.u||'')})}
document.addEventListener('input',e=>{if(e.target.type==='range')outs()});
const press=(box,attr,val)=>$$('button',box).forEach(b=>b.setAttribute('aria-pressed',b.dataset[attr]===val));

/* ---------- supply & demand ---------- */
function sd(id){
 const f=$('#'+id);if(!f)return;
 const svg=$('svg',f),dI=$('#'+id+'-d'),sI=$('#'+id+'-s'),pc=$('#'+id+'-pc'),pv=$('#'+id+'-p'),out=$('#'+id+'-o');
 let note='';
 const draw=()=>{
  const dd=+dI.value,ss=+sI.value,Ad=90+dd,As=10-ss;
  const g=P(svg,{x:[0,100],y:[0,100],xl:'Quantity',yl:'Price',r:.78,ml:48});
  const dl=(A,c)=>g.fn(q=>A-q,Math.max(0,A-100),Math.min(100,A),c,2);
  const sl=(A,c)=>g.fn(q=>A+q,Math.max(0,-A),Math.min(100,100-A),c,2);
  if(dd)dl(90,'k cs gh');if(ss)sl(10,'k cp gh');
  dl(Ad,'k cs');sl(As,'k cp');
  const dq=Math.min(97,Ad-3);g.t(dq,Ad-dq,'D','ts tb','end',-2,-10);
  const sq=Math.min(97,100-As-3);g.t(sq,As+sq,'S','tp tb','end',-12,-6);
  const Q=(Ad-As)/2,Pe=(Ad+As)/2;
  let txt;
  if(pc&&pc.checked){
   const Pb=+pv.value,Qd=clamp(Ad-Pb,0,100),Qs=clamp(Pb-As,0,100);
   g.path([[0,Pb],[100,Pb]],'k cw thin');
   if(Math.abs(Qs-Qd)>.5){g.path([[Math.min(Qd,Qs),Pb],[Math.max(Qd,Qs),Pb]],'k gap '+(Qs>Qd?'cp':'cs'));g.t((Qd+Qs)/2,Pb,Qs>Qd?'surplus':'shortage','tw tb','middle',0,Pb>50?20:-12)}
   g.dot(Qd,Pb,'d',6);g.dot(Qs,Pb,'d',6);g.dot(Q,Pe,'gdot',6);g.yt([Pb],v=>'$'+v);
   txt=Qs>Qd+.5?`At $${Pb}: buyers want ${fx(Qd,0)}, sellers offer ${fx(Qs,0)}. <b>Surplus of ${fx(Qs-Qd,0)}</b> → sellers cut the price toward $${fx(Pe,1)}.`:Qd>Qs+.5?`At $${Pb}: buyers want ${fx(Qd,0)}, sellers offer only ${fx(Qs,0)}. <b>Shortage of ${fx(Qd-Qs,0)}</b> → buyers bid the price up toward $${fx(Pe,1)}.`:`At $${Pb} the market clears: that's equilibrium.`;
  }else{
   if(dd||ss)g.dot(40,50,'gdot',6);
   g.guide(Q,Pe,fx(Q,0),'$'+fx(Pe,0));g.dot(Q,Pe,'d',7);
   txt=`Equilibrium: price <b>$${fx(Pe,1)}</b>, quantity <b>${fx(Q,1)}</b>.`+(dd||ss?` Versus the start ($50, 40): price ${arr(Pe-50)}, quantity ${arr(Q-40)}.`:'');
  }
  g.end();out.innerHTML=(note?note+'<br>':'')+txt;
 };
 mount(svg,draw);
 [dI,sI].forEach(x=>x.addEventListener('input',()=>{note='';draw()}));
 if(pc){pc.onchange=draw;pv.addEventListener('input',()=>{pc.checked=true;draw()})}
 $$('#'+id+'-ev button[data-n]').forEach(b=>b.onclick=()=>{dI.value=clamp(+dI.value+(+b.dataset.d||0),-30,30);sI.value=clamp(+sI.value+(+b.dataset.s||0),-30,30);note=b.dataset.n;if(pc)pc.checked=false;draw()});
 const r=$('#'+id+'-r');if(r)r.onclick=()=>{dI.value=0;sI.value=0;note='';if(pc)pc.checked=false;draw()};
}

/* ---------- PPB ---------- */
function ppb(){
 const svg=$('#ppb');if(!svg)return;const gb=$('#ppb-g'),sn=$('#ppb-snap'),out=$('#ppb-o');
 const a=8,b=10;let gr=1,px=6.5,py=3,g;
 const curveY=(x,A,B)=>B*Math.sqrt(Math.max(0,1-(x/A)**2));
 const draw=()=>{
  const A=a*gr,B=b*gr;
  g=P(svg,{x:[0,11],y:[0,13.5],xl:'Cars',yl:'Food',r:.78});
  if(gr>1)g.fn(x=>curveY(x,a,b),0,a,'k cw gh',90);
  g.fn(x=>curveY(x,A,B),0,A,'k cs',120);
  g.t(A*.8,curveY(A*.8,A,B),'PPB','ts tb','start',10,-4);
  const r=Math.hypot(px/A,py/B);let st;
  if(Math.abs(r-1)<.035){
   const y=curveY(px,A,B);
   if(px+1<=A){const y2=curveY(px+1,A,B);g.path([[px,y],[px+1,y],[px+1,y2]],'k cp thin');g.t(px+.5,y,'+1 car','tp','middle',0,-8);g.t(px+1,(y+y2)/2,'−'+fx(y-y2,1)+' food','tp','start',6,4);
    st=`<b>Efficient.</b> You're on the PPB, so nothing is wasted. One more car costs about <b>${fx(y-y2,1)} food</b>. Slide right along the curve and that cost keeps climbing.`}
   else st='<b>Efficient.</b> Almost all cars now: each extra car costs a huge amount of food.';
   py=y;
  }else if(r<1)st='<b>Inefficient.</b> Inside the PPB, resources are idle or badly allocated. You could have more of both goods.';
  else st="<b>Unattainable.</b> Outside the PPB: not possible with today's resources and technology. That's scarcity.";
  g.dot(px,py,'big',9);g.end();
  out.innerHTML=st+(gr>1?' The curve has shifted out: <b>economic growth</b>.':'');
 };
 mount(svg,draw);
 const mv=e=>{const rc=svg.getBoundingClientRect();px=clamp(g.iX(e.clientX-rc.left),0,10.8);py=clamp(g.iY(e.clientY-rc.top),0,13.3);draw()};
 svg.addEventListener('pointerdown',e=>{svg.setPointerCapture(e.pointerId);mv(e);svg.onpointermove=mv});
 svg.addEventListener('pointerup',()=>svg.onpointermove=null);
 svg.addEventListener('pointercancel',()=>svg.onpointermove=null);
 svg.addEventListener('keydown',e=>{const d={ArrowLeft:[-.25,0],ArrowRight:[.25,0],ArrowUp:[0,.25],ArrowDown:[0,-.25]}[e.key];if(!d)return;e.preventDefault();const A=a*gr,B=b*gr,on=Math.abs(Math.hypot(px/A,py/B)-1)<.035;px=clamp(px+d[0],0,10.8);py=on&&d[0]?curveY(Math.min(px,A),A,B):clamp(py+d[1],0,13.3);draw()});
 gb.onclick=()=>{gr=gr>1?1:1.25;gb.setAttribute('aria-pressed',gr>1);draw()};
 sn.onclick=()=>{const A=a*gr,B=b*gr,r=Math.hypot(px/A,py/B);if(r>0){px/=r;py/=r}else{px=A*.6;py=curveY(px,A,B)}draw()};
}

/* ---------- circular flow ---------- */
function cflow(){
 const T=['<b>Goods and services</b> go from the goods market to households, who are the demanders of products.','<b>Goods and services</b> are produced by firms and brought to the goods market. Firms are the suppliers of products.','<b>Factors of production</b> (land, labour, capital) are owned by households and sold in the factor market. Households are now the suppliers.','<b>Factors are hired</b> by firms in the factor market. Firms are now the demanders.','<b>Consumer spending</b>: households pay money for goods and services.','<b>Firms\' revenue</b>: the money from sales flows to firms.','<b>Factor payments</b>: firms pay wages, rent, interest and profits for the factors they use.','<b>Household income</b>: those factor payments become households\' income, which funds their spending. The loop closes.'];
 const gs=$$('#cf .fl'),out=$('#cf-o');if(!gs.length)return;
 gs.forEach(el=>{const on=()=>{gs.forEach(x=>x.classList.toggle('dim',x!==el));out.innerHTML=T[el.dataset.i]};el.addEventListener('click',on);el.addEventListener('mouseenter',on);el.addEventListener('focus',on)});
 $('#cf').addEventListener('mouseleave',()=>gs.forEach(x=>x.classList.remove('dim')));
}

/* ---------- positive / normative sorter ---------- */
function sorter(){
 const ul=$('#srt');if(!ul)return;const out=$('#srt-o');
 const S=[["Taxes on cigarettes should be raised in order to discourage smoking.","n"],["Taxing cigarettes discourages smoking.","p"],["Increasing wages encourages people to work more.","p"],["The government needs to open safe injection sites.","n"],["Safe injection sites reduce HIV transmission.","p"],["Elementary schools should have physical education every day.","n"],["Mental health problems reduce productivity in Canada by six billion dollars per year.","p"],["The government should lower taxes on wages to encourage people to work more.","n"],["Children are much less active than their parents were at their age.","p"],["The public health care system should provide more support for mental health.","n"]];
 let ok=0,done=0;
 const render=()=>{ok=0;done=0;ul.innerHTML=S.map((s,i)=>`<li data-i="${i}"><span data-r="${s[1]==='p'?'Positive: testable':'Normative: a value judgment'}">${esc(s[0])}</span><span class="bar"><button class="b sm" data-a="p">Positive</button><button class="b sm" data-a="n">Normative</button></span></li>`).join('');out.textContent='Pick an answer for each statement.'};
 ul.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const li=b.closest('li');if(li.classList.contains('ok')||li.classList.contains('no'))return;const right=S[li.dataset.i][1]===b.dataset.a;li.classList.add(right?'ok':'no');$$('button',li).forEach(x=>x.disabled=true);done++;if(right)ok++;out.innerHTML=done<S.length?`${ok} of ${done} right so far.`:`<b>${ok} of ${S.length} right.</b> Spot the "should" and "needs to".`});
 $('#srt-r').onclick=render;render();
}

/* ---------- slope ---------- */
function slope(){
 const svg=$('#slp');if(!svg)return;const b=$('#slp-b'),out=$('#slp-o');
 const draw=()=>{const m=+b.value,y3=2+3*m,y6=2+6*m;
  const g=P(svg,{x:[0,10],y:[-20,35],xl:'X',yl:'Y',r:.6});
  g.fn(x=>2+m*x,0,10,'k cs',2);
  g.path([[3,y3],[6,y3],[6,y6]],'k cp thin');
  g.t(4.5,y3,'Δx = 3','tp','middle',0,m>=0?18:-8);
  if(m)g.t(6,(y3+y6)/2,'Δy = '+fx(3*m,1),'tp','start',8,4);
  g.dot(3,y3,'d',5);g.dot(6,y6,'d',5);g.end();
  out.innerHTML=`Slope = Δy ÷ Δx = ${fx(3*m,1)} ÷ 3 = <b>${fx(m,1)}</b>. Each extra unit of X changes Y by ${fx(m,1)}. ${m>0?'Positive relationship.':m<0?'Negative relationship.':'Flat: Y doesn\'t respond to X.'}`};
 mount(svg,draw);b.addEventListener('input',draw);
}

/* ---------- money creation ---------- */
function mc(){
 const R=$('#mc-r');if(!R)return;const V=$('#mc-v'),C=$('#mc-c'),bars=$('#mc-bars'),out=$('#mc-o'),tb=$('#mc-t');
 const draw=()=>{const r=+R.value,v=+V.value/100,c=+C.value/100,k=1-v-c,D=r/(v+c);let h='';
  for(let i=0;i<8;i++){const d=r*k**i;h+=`<div class="br"><span>${i?'Round '+(i+1):'First deposit'}</span><i style="width:${(d/r*100).toFixed(1)}%"></i><b>+$${fx(d,2)}</b></div>`}
  bars.innerHTML=h+`<div class="br"><span>…and so on</span><span></span><b></b></div>`;
  out.innerHTML=`Total new deposits: ΔD = ΔR ÷ (v + c) = ${r} ÷ ${fx(v+c,2)} = <b>$${fx(D,1)}</b>. Multiplier = <b>${fx(1/(v+c),1)}×</b>.`+(c?` Cash held outside banks: $${fx(c*D,1)}.`:'');
  tb.innerHTML=`<tr><td>Reserves</td><td class="n">+$${fx(v*D,1)}</td><td>Deposits</td><td class="n">+$${fx(D,1)}</td></tr><tr><td>Loans</td><td class="n">+$${fx((1-v)*D,1)}</td><td>Capital</td><td class="n">+$0</td></tr>`};
 [R,V,C].forEach(x=>x.addEventListener('input',draw));draw();
}

/* ---------- bonds ---------- */
function bond(){
 const svg=$('#bd');if(!svg)return;const I=$('#bd-i'),out=$('#bd-o');
 const pv1=i=>100/(1+i/100),pv3=i=>[1,2,3].reduce((s,t)=>s+100/(1+i/100)**t,0);
 const draw=()=>{const i=+I.value;
  const g=P(svg,{x:[0,15],y:[0,310],xl:'Interest rate',yl:'Bond price',ml:60,r:.66});
  g.yt([0,100,200,300],v=>'$'+v).xt([0,5,10,15],v=>v+'%');
  g.fn(pv3,0,15,'k cs',60);g.fn(pv1,0,15,'k cp',60);
  g.t(15,pv3(15),'3-year bond','ts','end',0,-12);g.t(15,pv1(15),'1-year bond','tp','end',0,-12);
  g.guide(i,pv3(i));g.dot(i,pv3(i));g.dot(i,pv1(i));g.end();
  out.innerHTML=`At <b>${fx(i,1)}%</b>: a 1-year bond paying $100 is worth <b>$${fx(pv1(i))}</b>; a 3-year bond paying $100 a year is worth <b>$${fx(pv3(i))}</b>. Raise the rate and both prices fall.`};
 mount(svg,draw);I.addEventListener('input',draw);
}

/* ---------- money market + investment ---------- */
function mm(){
 const s1=$('#mm1');if(!s1)return;const s2=$('#mm2'),S=$('#mm-s'),D=$('#mm-d'),out=$('#mm-o');
 const ist=(ms,md)=>clamp(11-.12*(50+ms-md),.3,11.7);
 const draw=()=>{const ms=+S.value,md=+D.value,i=ist(ms,md),Iv=(11-i)/.1;
  let g=P(s1,{x:[0,100],y:[0,12],xl:'Quantity of money',yl:'Interest rate',r:.95,ml:50});
  g.yt([0,4,8,12].filter(v=>Math.abs(v-i)>.9),v=>v+'%');
  const mdl=(sh,c)=>g.fn(q=>11-.12*(q-sh),Math.max(0,sh-8.3),Math.min(100,sh+91.6),c,2);
  if(md)mdl(0,'k cs gh');if(ms)g.path([[50,0],[50,12]],'k cp gh');
  mdl(md,'k cs');g.path([[50+ms,0],[50+ms,12]],'k cp');
  g.t(50+ms,12,'MS','tp tb','start',6,12);const mq=Math.max(0,md-8.3)+3;g.t(mq,11-.12*(mq-md),'MD','ts tb','start',8,-8);
  g.guide(50+ms,i,null,fx(i,1)+'%');if(ms||md)g.dot(50,5,'gdot',5);g.dot(50+ms,i);g.end();
  g=P(s2,{x:[0,100],y:[0,12],xl:'Investment',yl:'Interest rate',r:.95,ml:50});
  g.yt([0,4,8,12].filter(v=>Math.abs(v-i)>.9),v=>v+'%');g.t(0,i,fx(i,1)+'%','tw','end',-6,4);
  g.fn(q=>11-.1*q,0,100,'k cm',2);g.t(96,11-9.6,'I','tm tb','end',0,-10);
  g.path([[0,i],[Iv,i]],'gd');g.guide(Iv,i,fx(Iv,0));if(ms||md)g.dot(60,5,'gdot',5);g.dot(Iv,i);g.end();
  const dI=Iv-60;
  out.innerHTML=`Interest rate <b>${fx(i,1)}%</b> (start: 5%) · investment <b>${fx(Iv,0)}</b> (start: 60). `+(dI>.5?'Investment ↑ → AE shifts up → AD shifts right → Y ↑ (and P ↑).':dI<-.5?'Investment ↓ → AE shifts down → AD shifts left → Y ↓.':'No net change in spending.')};
 mount(s1,draw);[S,D].forEach(x=>x.addEventListener('input',draw));
}

/* ---------- AD / AS stepper ---------- */
function adas(){
 const svg=$('#ad');if(!svg)return()=>{};const out=$('#ad-o'),nEl=$('#ad-n'),prev=$('#ad-prev'),next=$('#ad-next'),box=$('#ad-sc');
 const SC={
  dn:[[90,10,'Start: long-run equilibrium at Y*.'],[106,10,'AD shifts right (say an investment or export boom). Y is above Y*: an inflationary gap, and prices rise.'],[106,18,'Labour is scarce, so wages rise and SRAS shifts up. Output starts falling back.'],[106,26,'Back at Y*, with a permanently higher price level. With no validation, the inflation was a temporary burst (demand-pull).']],
  dv:[[90,10,'Start: long-run equilibrium at Y*.'],[106,10,'AD shifts right: inflationary gap.'],[122,26,'Wages rise (SRAS up), but the Bank of Canada validates by expanding the money supply (AD up again). Y stays above Y*.'],[138,42,'Same again: wages chase prices and the Bank validates. P keeps climbing: sustained inflation. Holding Y above Y* needs money growth that outruns expectations, so inflation accelerates.']],
  sn:[[90,10,'Start: long-run equilibrium at Y*.'],[90,26,'Supply shock (an oil price spike): SRAS shifts up. P rises and Y falls: stagflation.'],[90,18,'Recessionary gap: wages fall, but slowly (asymmetry). SRAS creeps back down.'],[90,10,'Eventually back to Y* and the old price level. Slow and painful.']],
  sv:[[90,10,'Start: long-run equilibrium at Y*.'],[90,26,'Supply shock: SRAS shifts up. Stagflation.'],[106,26,'The Bank validates: AD shifts right. Back to Y* quickly, but at a higher price level. Danger: if this feeds expectations, wages rise again and need validating again.']],
  di:[[90,10,'Sustained inflation: each period, expectations push SRAS up and the Bank validates by pushing AD up.'],[106,26,'One more period of validated inflation: Y stays at Y* while P rises.'],[106,34,'Phase 1, validation stops: AD stays put, but expectations keep pushing SRAS up. Inflation slows and output falls.'],[106,42,'Phase 2, stagflation: still-high expectations push SRAS up into a deeper recessionary gap, until expectations finally break and SRAS stops rising.'],[122,42,'Phase 3, recovery: here a one-time monetary expansion pushes AD back to Y*. The alternative is waiting for wages to fall, which is slow.']],
  c15:[[90,10,'E0: Y = Y*, unemployment 8%. All of it is frictional + structural, so the NAIRU is 8%.'],[106,10,'E1: a positive AD shock. Y > Y* and unemployment drops to 6.5%: cyclical unemployment of −1.5%.'],[106,26,'E2: excess demand pushes wages up, SRAS shifts up until Y = Y* again. Unemployment is back to 8%, all frictional + structural.']]
 };
 let cur='dn',st=0;
 const eq=(A,B)=>{const Y=(A-B)/1.6;return[Y,A-.8*Y]};
 const draw=()=>{
  const s=SC[cur],[A,B,note]=s[st],pts=s.map(x=>eq(x[0],x[1]));
  const ym=Math.ceil((Math.max(...pts.map(p=>p[1]))+24)/10)*10;
  const g=P(svg,{x:[0,100],y:[0,ym],xl:'Real GDP (Y)',yl:'Price level (P)',r:.72});
  g.path([[50,0],[50,ym]],'k cw thin');g.t(50,ym,'LRAS','tw tb','start',6,12);g.t(50,0,'Y*','tw','middle',0,17);
  const ad=(a,c)=>g.fn(y=>a-.8*y,Math.max(0,(a-ym)/.8),Math.min(100,a/.8),c,2);
  const as=(b,c)=>g.fn(y=>b+.8*y,Math.max(0,-b/.8),Math.min(100,(ym-b)/.8),c,2);
  if(st>0){const[pA,pB]=s[st-1];if(pA!==A)ad(pA,'k cs gh');if(pB!==B)as(pB,'k cp gh')}
  ad(A,'k cs');as(B,'k cp');
  const ax=Math.max(0,(A-ym)/.8)+2;g.t(ax,A-.8*ax,'AD','ts tb','start',8,-8);
  const sx=Math.min(97,(ym-B)/.8-3);g.t(sx,B+.8*sx,'SRAS','tp tb','end',-12,-6);
  for(let k=0;k<=st;k++){const[y,p]=pts[k];g.dot(y,p,k===st?'d':'d sm',k===st?7:4);if(k===st||Math.hypot(y-pts[st][0],p-pts[st][1])>4)g.t(y,p,'E'+k,'tw','start',9,k===st?-8:14)}
  g.end();
  const[Y,Pp]=pts[st],u=8-.15*(Y-50),gap=Math.abs(Y-50)<.5?'no output gap':Y>50?'inflationary gap':'recessionary gap';
  out.innerHTML=`<b>Step ${st+1}.</b> ${note}<br><span class="m">Y = ${fx(Y,0)} vs Y* = 50 · P = ${fx(Pp,0)} · ${gap} · unemployment ≈ ${fx(u,1)}% (NAIRU 8%)</span>`;
  nEl.textContent=`${st+1} / ${s.length}`;prev.disabled=st===0;next.disabled=st===s.length-1;
 };
 const set=k=>{cur=k;st=0;press(box,'s',k);draw()};
 $$('button',box).forEach(b=>b.onclick=()=>set(b.dataset.s));
 prev.onclick=()=>{if(st>0){st--;draw()}};next.onclick=()=>{if(st<SC[cur].length-1){st++;draw()}};
 mount(svg,draw);return set;
}

/* ---------- inflation builder ---------- */
function ib(){
 const og=$('#ib-og');if(!og)return;const ex=$('#ib-ex'),sh=$('#ib-sh'),box=$('#ib'),out=$('#ib-o');
 const z=5/21*100;
 const row=(l,v,c,t)=>{const w=Math.abs(v)/21*100;return`<div class="ibr${t?' tot':''}"><span>${l}</span><div class="trk"><i class="${c}" style="left:${(v>=0?z:z-w).toFixed(2)}%;width:${w.toFixed(2)}%"></i><u style="left:${z.toFixed(2)}%"></u></div><b>${v>0?'+':''}${fx(v,1)}%</b></div>`};
 const draw=()=>{const a=+og.value,b=+ex.value,c=+sh.value,t=a+b+c;
  box.innerHTML=row('Output-gap',a,'pk')+row('Expected',b,'sk')+row('Supply shock',c,'mn')+row('Actual inflation',t,'wt',1);
  out.innerHTML=a===0&&c===0?'No gap and no shock: actual = expected. Inflation can stay constant, as long as the central bank validates it.':t>b?`Actual (${fx(t,1)}%) is above expected (${fx(b,1)}%), so expectations will probably rise next round.`:`Actual (${fx(t,1)}%) is below expected (${fx(b,1)}%), so expectations will probably fall.`};
 [og,ex,sh].forEach(x=>x.addEventListener('input',draw));draw();
}

/* ---------- labour market ---------- */
function lm(){
 const svg=$('#lm');if(!svg)return;const D=$('#lm-d'),out=$('#lm-o'),box=$('#lm-m');let mode='sticky';
 const draw=()=>{const dm=+D.value,Dd=90+dm,we=(Dd+10)/2,w=mode==='flex'?we:50+.25*(we-50),Ld=(Dd-w)/.8,Ls=(w-10)/.8;
  const g=P(svg,{x:[0,100],y:[0,100],xl:'Employment (L)',yl:'Real wage (w)',r:.74});
  g.fn(l=>10+.8*l,0,100,'k cp',2);g.t(98,88.4,'Labour supply','tp','end',0,-10);
  if(dm)g.fn(l=>90-.8*l,0,100,'k cs gh',2);
  g.fn(l=>Dd-.8*l,Math.max(0,(Dd-100)/.8),Math.min(100,Dd/.8),'k cs',2);
  const lx=Math.min(98,Dd/.8-2);g.t(lx,Dd-.8*lx,'Labour demand','ts','end',0,-10);
  g.path([[0,w],[100,w]],'gd');g.t(0,w,'w','tw tb','end',-8,4);
  if(Math.abs(Ls-Ld)>.5){g.path([[Ld,w],[Ls,w]],'k gap '+(Ls>Ld?'cp':'cs'));g.t((Ld+Ls)/2,w,Ls>Ld?'unemployed':'shortage','tw tb','middle',0,-12)}
  g.dot(Ld,w,'d',6);if(Math.abs(Ls-Ld)>.5)g.dot(Ls,w,'d sm',5);g.end();
  out.innerHTML=mode==='flex'?`The wage adjusts all the way to <b>${fx(we,0)}</b>. Everyone who wants work at that wage has it: the market clears, so <b>no involuntary unemployment</b>. Employment just rises or falls.`:Ls>Ld+.5?`Demand fell, but the wage only dropped to ${fx(w,0)} (it would clear at ${fx(we,0)}). Firms hire ${fx(Ld,0)}, while ${fx(Ls,0)} want work: <b>${fx(Ls-Ld,0)} involuntarily unemployed</b>. That's cyclical unemployment.`:Ld>Ls+.5?`Demand rose, but the wage only rose to ${fx(w,0)}. Firms want ${fx(Ld,0)} workers, only ${fx(Ls,0)} offer: a <b>labour shortage</b> of ${fx(Ld-Ls,0)}.`:'Normal times: the market clears at w₀.'};
 $$('button',box).forEach(b=>b.onclick=()=>{mode=b.dataset.m;press(box,'m',mode);draw()});
 D.addEventListener('input',draw);mount(svg,draw);
}

/* ---------- debt-to-GDP ---------- */
function dt(){
 const svg=$('#dt');if(!svg)return;const X=$('#dt-x'),R=$('#dt-r'),G=$('#dt-g'),D0=$('#dt-d'),out=$('#dt-o');
 const draw=()=>{const x=+X.value/100,r=+R.value/100,gg=+G.value/100,d0=+D0.value/100;let d=d0;const p=[[0,d0*100]];
  for(let t=1;t<=30;t++){d=d+x+(r-gg)*d;p.push([t,d*100])}
  const ys=p.map(q=>q[1]),lo=Math.max(-100,Math.min(0,...ys)),hi=Math.min(400,Math.max(100,...ys))*1.08;
  const g=P(svg,{x:[0,30],y:[lo,hi],xl:'Years from now',yl:'Debt ÷ GDP',r:.62,ml:56});
  g.yt(nice(lo,hi),v=>v+'%').xt([0,10,20,30]);
  g.path([[0,d0*100],[30,d0*100]],'gd');
  g.path(p.map(q=>[q[0],clamp(q[1],lo,hi)]),'k cp');
  const dl=clamp(d*100,lo,hi);g.dot(30,dl);g.t(30,dl,fx(d*100,0)+'%'+(d*100>400?'+':''),'tw tb','end',-10,-10);g.end();
  const need=-(r-gg)*d0*100;
  out.innerHTML=`After 30 years: <b>${fx(d*100,0)}% of GDP</b> (from ${fx(d0*100,0)}%). To hold d steady at ${fx(d0*100,0)}%, x would need to be <b>${fx(need,1)}% of GDP</b>${need<-.01?': a primary surplus.':need>.01?': a primary deficit is affordable because growth beats the interest rate.':'.'}`};
 mount(svg,draw);[X,R,G,D0].forEach(e=>e.addEventListener('input',draw));
}

/* ---------- budget function ---------- */
function bf(){
 const svg=$('#bf');if(!svg)return;const Gs=$('#bf-g'),Ya=$('#bf-y'),out=$('#bf-o');
 const def=(y,s)=>16+s-.25*y;
 const draw=()=>{const s=+Gs.value,y=+Ya.value,d=def(y,s),cad=def(60,s);
  const g=P(svg,{x:[0,100],y:[-16,24],xl:'Real GDP (Y)',yl:'Deficit (+) / surplus (−)',r:.7});
  g.t(100,0,'balanced budget','',  'end',-2,-6);
  g.path([[60,-16],[60,24]],'k cw thin');g.t(60,24,'Y*','tw tb','start',6,12);
  if(s)g.fn(v=>def(v,0),0,100,'k cp gh',2);
  g.fn(v=>def(v,s),0,100,'k cp',2);g.t(4,def(4,s),'budget line','tp','start',4,-10);
  g.dot(60,cad,'d',6);g.t(60,cad,'CAD','tm tb','start',10,-10);
  g.dot(y,d,'d',7);g.t(y,d,'actual','tw tb',y>60?'start':'end',y>60?10:-10,-8);g.end();
  out.innerHTML=`Actual deficit <b>${fx(d,1)}</b> · cyclically adjusted (at Y*) <b>${fx(cad,1)}</b>. `+(y<59.5?`The extra ${fx(d-cad,1)} is just the recession, not policy.`:y>60.5?`The boom is making the budget look ${fx(cad-d,1)} better than policy really is.`:'At Y*, actual = CAD.')+(s>0?' Higher G raised the CAD: an <b>expansionary</b> stance.':s<0?' Lower G cut the CAD: a <b>contractionary</b> stance.':'')};
 mount(svg,draw);[Gs,Ya].forEach(e=>e.addEventListener('input',draw));
}

/* ---------- Crusoe & Friday ---------- */
function cr(){
 const s1=$('#cr1');if(!s1)return;const s2=$('#cr2'),s3=$('#cr3'),Pp=$('#cr-p'),Xx=$('#cr-x'),out=$('#cr-o');
 const o={x:[0,12],y:[0,12],xl:'Fish',yl:'Coconuts',r:.95,ml:38,maxH:330};
 const draw=()=>{const p=+Pp.value;let X=+Xx.value;if(X/p>10){X=Math.floor(10*p*2)/2;Xx.value=X;outs()}
  let g=P(s1,o);
  g.path([[0,10],[5,0]],'k cs');g.t(5,0,'PPB','ts','start',4,-8);
  const cx=Math.min(12,10/p);g.path([[0,10],[cx,10-p*cx]],'k cp dash');
  g.dot(2,6,'d sm',5);g.t(2,6,'A','tw','end',-8,4);g.dot(0,10,'d sm',5);g.t(0,10,'P','tw','start',8,-6);
  g.dot(X/p,10-X,'d',7);g.t(X/p,10-X,'C','tw tb','start',9,-6);g.t(12,12,'Crusoe','tw tb','end',0,4);g.end();
  g=P(s2,o);
  g.path([[0,5],[10,0]],'k cs');g.t(2,4,'PPB','ts','start',4,-6);
  const fx0=Math.max(0,10-12/p);g.path([[10,0],[fx0,p*(10-fx0)]],'k cp dash');
  g.dot(6,2,'d sm',5);g.t(6,2,'A','tw','start',8,-4);g.dot(10,0,'d sm',5);g.t(10,0,'P','tw','start',8,-6);
  g.dot(10-X/p,X,'d',7);g.t(10-X/p,X,'C','tw tb','start',9,-6);g.t(12,12,'Friday','tw tb','end',0,4);g.end();
  g=P(s3,{...o,x:[0,16],y:[0,16]});
  g.path([[0,15],[10,10],[15,0]],'k cs');g.t(1,14.5,'joint PPB','ts','start',0,-10);
  g.dot(8,8,'d sm',5);g.t(8,8,'A (8, 8)','tw','end',-8,12);g.dot(10,10,'d',7);g.t(10,10,'specialized (10, 10)','tw tb','end',-10,22);g.t(16,16,'Together','tw tb','end',0,4);g.end();
  const okC=p<2-1e-9,okF=p>.5+1e-9;
  out.innerHTML=`Crusoe makes 10 coconuts, sends ${fx(X,1)}, gets ${fx(X/p,1)} fish → eats <b>${fx(10-X,1)} coconuts + ${fx(X/p,1)} fish</b> (autarky: 6 + 2). Friday makes 10 fish → eats <b>${fx(X,1)} coconuts + ${fx(10-X/p,1)} fish</b> (autarky: 2 + 6). `+(X===0?'Slide "coconuts traded" to trade.':!okF?'<span class="warn">Friday says no:</span> at this price a coconut costs him at least 2 fish, no better than making it himself.':!okC?"<span class=\"warn\">Crusoe says no:</span> he can make a fish himself for 2 coconuts, so he won't pay that much.":'Both end up <b>beyond their own PPB</b>: both gain.')};
 mount(s1,draw);[Pp,Xx].forEach(e=>e.addEventListener('input',draw));
}

/* ---------- small country: exchange vs specialization ---------- */
function sc(){
 const svg=$('#sc');if(!svg)return;const Pp=$('#sc-p'),out=$('#sc-o');
 const draw=()=>{const p=+Pp.value,h=10*Math.SQRT1_2,a=[h,h],k=Math.hypot(1,p),d=[10*p/k,10/k];
  let b;if(p<1)b=[a[0]+2.5,a[1]-2.5*p];else{const s=2.5/p;b=[a[0]-s,a[1]+s*p]}
  const f=[b[0],d[1]-p*(b[0]-d[0])],top=Math.max(12,f[1]+1.5,b[1]+1.5),rt=Math.max(12,b[0]+1.5);
  const g=P(svg,{x:[0,rt],y:[0,top],xl:'Good X',yl:'Good Y',r:.78});
  g.fn(x=>Math.sqrt(Math.max(0,100-x*x)),0,10,'k cs',100);g.t(9.9,1.4,'PPB','ts tb','end',-8,0);
  const flat=Math.abs(p-1)<.05;
  const ln=(pt,c)=>{const x1=Math.max(0,pt[0]-(top-pt[1])/p),x2=Math.min(rt,pt[0]+pt[1]/p);g.path([[x1,pt[1]+p*(pt[0]-x1)],[x2,pt[1]-p*(x2-pt[0])]],c)};
  if(!flat){ln(a,'k cw thin dash');ln(d,'k cp');
   g.dot(b[0],b[1],'d sm',5);g.t(b[0],b[1],'b','tw tb','start',8,16);g.dot(d[0],d[1],'d',6);g.t(d[0],d[1],'d','tp tb','end',-9,-6);g.dot(f[0],f[1],'d',7);g.t(f[0],f[1],'f','tp tb','start',9,-6)}
  g.dot(a[0],a[1],'d sm',5);g.t(a[0],a[1],'a','tw tb','end',-8,-6);g.end();
  out.innerHTML=flat?'The world price matches the home trade-off (1 X = 1 Y at a): no gains from trade.':`World price: 1 X = ${fx(p,2)} Y, ${p<1?'cheaper':'dearer'} than at home (1 X = 1 Y at a), so the country ${p<1?'imports':'exports'} X. <b>a → b</b>: gains from exchange, same production. <b>Produce at d</b>, where the PPB's slope equals the world price, then trade to <b>f</b>: extra gains from specialization.`};
 mount(svg,draw);Pp.addEventListener('input',draw);
}

/* ---------- comparative advantage calculator ---------- */
function ca(){
 const out=$('#ca-o');if(!out)return()=>{};let m='out';
 const PR={cf:['out','Crusoe','Friday','coconuts','fish',10,5,5,10],fg:['out','France','Germany','red wine','white wine',4,2,1,1],p1:['out','Tristan','Thomas','fishing lures','lawns mowed',12,3,6,6],p2:['in','Denmark','Finland','dozen eggs','lb ham',10,6,6,4]};
 const ids=['n1','n2','g1','g2','a1','a2','b1','b2'].map(k=>$('#ca-'+k));
 const setM=v=>{m=v;press($('#ca-m'),'m',m);$('#ca-u').textContent=m==='out'?'Numbers = units each producer makes per day (or per unit of resources).':'Numbers = hours (inputs) each producer needs per unit.'};
 const draw=()=>{const[n1,n2,g1,g2]=ids.slice(0,4).map(e=>esc(e.value.trim()||'?')),[a1,a2,b1,b2]=ids.slice(4).map(e=>+e.value);
  if(!(a1>0&&a2>0&&b1>0&&b2>0)){out.innerHTML='Enter four positive numbers.';return}
  const oa=m==='out'?a2/a1:a1/a2,ob=m==='out'?b2/b1:b1/b2;
  const better=(x,y)=>m==='out'?(x>y?n1:x<y?n2:'neither'):(x<y?n1:x>y?n2:'neither');
  const c1=oa<ob?n1:oa>ob?n2:null,c2=c1?(c1===n1?n2:n1):null;
  out.innerHTML=`<div class="scroll"><table class="t"><tr><th>Opportunity cost</th><th>of 1 ${g1}</th><th>of 1 ${g2}</th></tr><tr><td>${n1}</td><td>${fx(oa)} ${g2}</td><td>${fx(1/oa)} ${g1}</td></tr><tr><td>${n2}</td><td>${fx(ob)} ${g2}</td><td>${fx(1/ob)} ${g1}</td></tr></table></div><p><b>Absolute advantage:</b> ${g1} → ${better(a1,b1)}; ${g2} → ${better(a2,b2)}.</p><p><b>Comparative advantage:</b> ${c1?`${g1} → <b>${c1}</b>; ${g2} → <b>${c2}</b>.`:'none. Opportunity costs are equal, so there are no gains from trade.'}</p>${c1?`<p>Both gain at any price between <b>${fx(Math.min(oa,ob))} and ${fx(Math.max(oa,ob))} ${g2}</b> per ${g1}.</p>`:''}`};
 const load=k=>{const p=PR[k];setM(p[0]);ids.forEach((el,i)=>el.value=p[i+1]);draw()};
 $$('#ca-m button').forEach(b=>b.onclick=()=>{setM(b.dataset.m);draw()});
 $$('#ca-pre button').forEach(b=>b.onclick=()=>load(b.dataset.p));
 ids.forEach(e=>e.addEventListener('input',draw));setM('out');draw();
 return load;
}

/* ---------- foreign exchange ---------- */
function fxw(){
 const svg=$('#fx');if(!svg)return()=>{};const out=$('#fx-o'),mb=$('#fx-m');let sS=0,dS=0,mode='flex',note='';
 const EV={oilUp:[15,0,'World oil price up: foreigners need more C$ to buy Canadian oil, so the supply of euros shifts right.'],oilDn:[-15,0,'World oil price down: export earnings fall, so the supply of euros shifts left.'],euR:[-10,10,'European rates up: fewer euros offered for C$ (supply left) and more Canadians want euros to invest there (demand right).'],caR:[10,-10,'Canadian rates up: capital flows in. More euros offered (supply right), fewer wanted (demand left).'],infl:[-10,10,'Canadian inflation above Europe\'s: Canadian goods get pricier abroad (supply of € left) and European goods relatively cheaper (demand for € right).'],imp:[0,15,'Canadians buy more European goods: demand for euros shifts right.']};
 const draw=()=>{const Bs=10-.8*sS,Ad=90+.8*dS,Q=(Ad-Bs)/1.6,y=Ad-.8*Q,e=1+y/100;
  const g=P(svg,{x:[0,100],y:[0,100],xl:'Quantity of euros',yl:'e ($C per €)',r:.74,ml:58});
  g.yt([0,25,50,75,100],v=>fx(1+v/100,2));
  const sl=(b,c)=>g.fn(q=>b+.8*q,Math.max(0,-b/.8),Math.min(100,(100-b)/.8),c,2),dl=(a,c)=>g.fn(q=>a-.8*q,Math.max(0,(a-100)/.8),Math.min(100,a/.8),c,2);
  if(sS)sl(10,'k cp gh');if(dS)dl(90,'k cs gh');sl(Bs,'k cp');dl(Ad,'k cs');
  const sx=Math.min(96,(100-Bs)/.8-3);g.t(sx,Bs+.8*sx,'S of €','tp tb','end',-12,-6);
  const dx=Math.max(0,(Ad-100)/.8)+2;g.t(dx,Ad-.8*dx,'D for €','ts tb','start',8,-8);
  let txt;
  if(mode==='flex'){g.guide(Q,y);if(sS||dS)g.dot(50,50,'gdot',6);g.dot(Q,y,'d',7);
   txt=`e = <b>${fx(e,2)}</b> C$ per € (start: 1.50). `+(e<1.495?'Fewer C$ per euro: the <b>C$ appreciated</b>.':e>1.505?'More C$ per euro: the <b>C$ depreciated</b>.':'No change.')}
  else{const Qs=clamp((50-Bs)/.8,0,100),Qd=clamp((Ad-50)/.8,0,100);g.path([[0,50],[100,50]],'k cw thin');g.t(100,50,'peg 1.50','tw tb','end',0,-8);
   if(Math.abs(Qs-Qd)>.5)g.path([[Math.min(Qs,Qd),50],[Math.max(Qs,Qd),50]],'k gap '+(Qs>Qd?'cp':'cs'));g.dot(Qs,50,'d',6);g.dot(Qd,50,'d',6);
   txt=Qs>Qd+.5?`Excess supply of euros (${fx(Qs-Qd,0)}): the C$ wants to appreciate, so the Bank of Canada <b>buys euros</b>, adding to its reserves (and to Canada's money supply).`:Qd>Qs+.5?`Excess demand for euros (${fx(Qd-Qs,0)}): the C$ wants to depreciate, so the Bank <b>sells euros</b> from its reserves.`:'At the peg, supply equals demand: no intervention needed.'}
  g.end();out.innerHTML=(note?note+'<br>':'')+txt};
 const apply=k=>{const[s,d,n]=EV[k];sS=clamp(sS+s,-40,40);dS=clamp(dS+d,-40,40);note=n};
 $$('#fx-ev button[data-e]').forEach(b=>b.onclick=()=>{apply(b.dataset.e);draw()});
 $('#fx-r').onclick=()=>{sS=dS=0;note='';draw()};
 $$('button',mb).forEach(b=>b.onclick=()=>{mode=b.dataset.m;press(mb,'m',mode);draw()});
 mount(svg,draw);
 return w=>{sS=dS=0;mode='flex';press(mb,'m','flex');apply('oilUp');if(w==='b')apply('euR');draw();svg.scrollIntoView({block:'center'})};
}

/* ---------- balance of payments ---------- */
function bop(){
 const bars=$('#bp-bars');if(!bars)return;const log=$('#bp-log');let CA=0,KA=0;
 const T={t1:[-100,100,'Import: CA −100. Foreigner buys a Canadian bond: KA +100.'],t2:[100,-100,'Export: CA +100. Canadian buys Chinese shares: KA −100.'],t3:[0,0,'Import: CA −100. Export of maple syrup: CA +100. Both entries in the current account.'],t4:[0,0,'Foreigner buys a Canadian firm: KA +100. Canadian buys a US bond: KA −100. Both in the capital account.']};
 const row=(l,v,mx,c)=>{const w=Math.abs(v)/mx*50;return`<div class="ibr"><span>${l}</span><div class="trk"><i class="${c}" style="left:${(v>=0?50:50-w).toFixed(2)}%;width:${w.toFixed(2)}%"></i><u style="left:50%"></u></div><b>${v>0?'+':''}${v}</b></div>`};
 const draw=t=>{const mx=Math.max(300,Math.abs(CA),Math.abs(KA));bars.innerHTML=row('Current account',CA,mx,'sk')+row('Capital account',KA,mx,'pk')+row('BOP = CA + KA',CA+KA,mx,'wt');log.innerHTML=(t?t+' ':'Each transaction is recorded twice, once as a credit and once as a debit. ')+'<b>The BOP stays at 0.</b>'};
 $$('#bp-ev button').forEach(b=>b.onclick=()=>{const[c,k,t]=T[b.dataset.t];CA+=c;KA+=k;draw(t)});
 $('#bp-r').onclick=()=>{CA=KA=0;draw()};draw();
}

/* ---------- PPP ---------- */
function ppp(){
 const E=$('#pp-e');if(!E)return;const PE=$('#pp-pe'),PC=$('#pp-pc'),out=$('#pp-o'),bars=$('#pp-bars');
 const draw=()=>{const e=+E.value,pe=+PE.value,pc=+PC.value;if(!(pe>0&&pc>0)){out.textContent='Enter two positive prices.';bars.innerHTML='';return}
  const cost=e*pe,pr=pc-cost,par=pc/pe,mx=Math.max(cost,pc)*1.05;
  bars.innerHTML=`<div class="br"><span>Price in Canada</span><i style="width:${(pc/mx*100).toFixed(1)}%"></i><b>$${fx(pc)}</b></div><div class="br"><span>European price in C$</span><i class="sk" style="width:${(cost/mx*100).toFixed(1)}%"></i><b>$${fx(cost)}</b></div>`;
  out.innerHTML=`PPP exchange rate: <b>${fx(par,2)}</b> C$ per €. `+(pr>.005?`Buy in Europe for $${fx(cost)}, sell in Canada for $${fx(pc)}: <b>$${fx(pr)} profit</b> each. Arbitrageurs demand more euros, so e rises toward ${fx(par,2)}.`:pr<-.005?`Buy in Canada, sell in Europe: <b>$${fx(-pr)} profit</b> each. Arbitrageurs supply euros, so e falls toward ${fx(par,2)}.`:'No profit to make: e already equals PPP.')};
 [E,PE,PC].forEach(x=>x.addEventListener('input',draw));draw();
}

/* ---------- marker & notes ---------- */
function marker(){
 const COL={y:'Yellow',g:'Green',p:'Pink',b:'Blue',o:'Orange'},HEX={y:'#ffe066',g:'#93eba9',p:'#ffa3c4',b:'#a6dcff',o:'#ffbf7a'};
 const EX='figure,svg,button,input,select,textarea,output,label,.mk-ui';
 const BLK=/^(UL|OL|TABLE|TBODY|THEAD|TFOOT|TR|DL|DETAILS|SECTION|ARTICLE|DIV|ASIDE|FIGURE|NAV|MAIN)$/;
 const LK='econ-marks-v1',CK='econ-marker-colour';
 const H=new Map(),els=new Map(),lost=new Set();
 const dock=$('#mk'),tg=$('#mk-t'),pan=$('#mk-p'),er=$('#mk-er'),cnt=$('#mk-n'),hint=$('#mk-h'),st=$('#mk-st');
 const pop=$('#mk-pop'),nt=$('#mk-nt'),ls=$('#mk-ls'),li=$('#mk-li'),clr=$('#mk-clr');
 let on=false,erase=false,col=null,touch=false,just=0,popId=null,noteOn=false,selT,ntT,clrT,flT,chain=Promise.resolve(),busy=null;
 const pend=new Set(),coarse=matchMedia('(pointer:coarse)').matches;
 let cur='y';try{const c=localStorage.getItem(CK);if(COL[c])cur=c}catch(e){}

 /* data */
 function clean(o){
  if(!o||typeof o!=='object')return null;
  const id=String(o.id||''),s=+o.s,e=+o.e;
  if(!/^[\w.~:@+-]{1,64}$/.test(id)||!Number.isInteger(s)||!Number.isInteger(e)||s<0||e<=s)return null;
  return{id,a:String(o.a||'').slice(0,24),s,e,t:String(o.t||'').slice(0,3000),c:COL[o.c]?o.c:'y',n:String(o.n||'').slice(0,4000),ts:+o.ts||0,sy:!!o.sy};
 }
 const body=h=>({a:h.a,s:h.s,e:h.e,t:h.t,c:h.c,n:h.n,ts:h.ts});
 const saveLocal=()=>{try{localStorage.setItem(LK,JSON.stringify([...H.values()]))}catch(e){}};
 try{(JSON.parse(localStorage.getItem(LK))||[]).forEach(o=>{const h=clean(o);if(h)H.set(h.id,h)})}catch(e){}

 /* text positions inside a chapter, skipping figures and controls */
 const tnodes=root=>{const w=document.createTreeWalker(root,5,{acceptNode:n=>n.nodeType===1?(n.matches(EX)?2:3):1}),a=[];let n;while(n=w.nextNode())a.push(n);return a};
 function off(root,ns,c,o){const r=document.createRange();r.setStart(c,o);let a=0;for(const t of ns){if(t===c)return a+o;if(r.comparePoint(t,0)>=0)return a;a+=t.length}return a}
 function nearest(full,t,s){let best=-1,i=full.indexOf(t);while(i>=0){if(best<0||Math.abs(i-s)<Math.abs(best-s))best=i;i=full.indexOf(t,i+1)}return best}
 function wrap(h){
  const root=document.getElementById(h.a);if(!root||!root.matches('article.ch'))return false;
  const ns=tnodes(root),full=ns.map(t=>t.data).join('');let s=h.s,e=h.e;
  if(full.slice(s,e).slice(0,h.t.length)!==h.t||(h.t.length<3000&&e-s!==h.t.length)){if(!h.t)return false;const i=nearest(full,h.t,s);if(i<0)return false;s=h.s=i;e=h.e=i+h.t.length}
  const out=[];let a=0;
  for(const t of ns){
   const L=t.length,x=Math.max(s,a),y=Math.min(e,a+L);
   if(x<y&&!(t.data.slice(x-a,y-a).trim()===''&&BLK.test(t.parentElement.tagName))){
    let n=t;if(x>a)n=n.splitText(x-a);if(y<a+L)n.splitText(y-x);
    const m=document.createElement('mark');m.className='hl';m.dataset.id=h.id;m.dataset.c=h.c;n.replaceWith(m);m.append(n);out.push(m);
   }
   a+=L;if(a>=e)break;
  }
  if(!out.length)return false;els.set(h.id,out);paint(h);return true;
 }
 function unwrap(id){for(const m of els.get(id)||[]){const p=m.parentNode;if(!p)continue;while(m.firstChild)p.insertBefore(m.firstChild,m);m.remove();p.normalize()}els.delete(id)}
 function paint(h){const ms=els.get(h.id)||[];ms.forEach(m=>{m.dataset.c=h.c;m.classList.remove('nt')});if(h.n.trim()&&ms.length)ms[ms.length-1].classList.add('nt')}
 function render(){
  for(const id of [...els.keys()])if(!H.has(id))unwrap(id);
  lost.clear();
  [...H.values()].sort((a,b)=>a.ts-b.ts).forEach(h=>{if(els.has(h.id))paint(h);else if(!wrap(h))lost.add(h.id)});
  cnt.textContent=H.size;if(!ls.hidden)list();
 }

 /* saving: this browser always, your account when the page can reach it */
 const say=t=>{st.textContent=t};
 const sleep=ms=>new Promise(r=>setTimeout(r,ms));
 async function write(id,tries=0){
  const h=H.get(id);
  try{
   if(h)await col.doc(id).set(body(h));else await col.doc(id).delete();
   const c=H.get(id);if(c&&!c.sy){c.sy=true;saveLocal()}
  }catch(e){
   const code=e&&e.code;
   if(code==='unavailable'&&!tries){await sleep(600+Math.random()*900);return write(id,1)}
   say(code==='quota_exceeded'?'Your account storage is full. Delete some marks to keep syncing.':'Couldn’t sync that change. It’s saved in this browser.');
  }
 }
 function push(id){
  saveLocal();if(!col||pend.has(id))return;pend.add(id);
  chain=chain.then(async()=>{pend.delete(id);busy=id;await write(id);busy=null});
 }
 function merge(docs,live){
  const R=new Map();
  for(const d of docs){const h=clean(Object.assign({},d.data(),{id:d.id}));if(h){h.sy=true;R.set(h.id,h)}}
  const up=[];
  for(const [id,h] of H)if(!R.has(id)&&live&&!pend.has(id)&&busy!==id){if(h.sy)H.delete(id);else up.push(id)}
  for(const [id,h] of R)if(!pend.has(id)&&busy!==id)H.set(id,h);
  render();saveLocal();up.forEach(push);
  if(popId&&!H.has(popId))closePop(false);
 }
 (async()=>{
  try{
   const c=window.claude;if(!c||typeof c.use!=='function')return;
   const [db,us]=await Promise.all([c.use('db'),c.use('user')]);if(!db||!us)return;
   const uid=await us.id();if(!uid)return;
   col=db.collection('data/users/'+uid);
   say('Connecting to your account…');
   let tm=setTimeout(()=>say('Can’t reach your account yet. Marks are saved in this browser.'),10000);
   col.onSnapshot(snap=>{const live=!snap.metadata.fromCache;if(live){clearTimeout(tm);say('Marks sync to your account.')}merge(snap.docs,live)},
    e=>{clearTimeout(tm);col=null;say('Sync stopped. Marks are saved in this browser.')});
  }catch(e){col=null}
 })();

 /* making marks */
 function fromSel(){
  if(!on||erase)return;
  const sel=getSelection();if(!sel.rangeCount||sel.isCollapsed)return;
  const r=sel.getRangeAt(0),el=n=>n.nodeType===1?n:n.parentElement;
  const root=el(r.startContainer).closest('article.ch')||el(r.endContainer).closest('article.ch');if(!root)return;
  const ns=tnodes(root),full=ns.map(t=>t.data).join('');
  let s=root.contains(r.startContainer)?off(root,ns,r.startContainer,r.startOffset):0;
  let e=root.contains(r.endContainer)?off(root,ns,r.endContainer,r.endOffset):full.length;
  while(s<e&&/\s/.test(full[s]))s++;while(e>s&&/\s/.test(full[e-1]))e--;
  if(e-s<1)return;
  sel.removeAllRanges();just=Date.now();
  const h={id:'h'+Date.now().toString(36)+Math.random().toString(36).slice(2,7),a:root.id,s,e,t:full.slice(s,e).slice(0,3000),c:cur,n:'',ts:Date.now(),sy:false};
  H.set(h.id,h);if(!wrap(h))lost.add(h.id);cnt.textContent=H.size;push(h.id);if(!ls.hidden)list();
 }
 function del(id){closePop(false);H.delete(id);unwrap(id);lost.delete(id);cnt.textContent=H.size;push(id);if(!ls.hidden)list()}
 function set(id,p){const h=H.get(id);if(!h)return;Object.assign(h,p);paint(h);push(id);if(!ls.hidden)list()}

 /* toolbar */
 const pressC=(box,c)=>$$('button',box).forEach(b=>b.setAttribute('aria-pressed',b.dataset.c===c));
 const tone=()=>{document.body.style.setProperty('--mk',HEX[cur]);pressC($('#mk-sw'),erase?'':cur)};
 const hintTxt=()=>{hint.textContent=erase?(coarse?'Tap a mark to erase it.':'Click a mark to erase it.'):coarse?'Press and hold to select text; it’s marked a moment after you stop. Tap a mark to add a note.':'Select text to mark it. Click a mark to add a note.'};
 function mode(v){on=v;tg.setAttribute('aria-pressed',on);pan.hidden=!on;document.body.classList.toggle('mk-on',on);if(!on){erase=false;er.setAttribute('aria-pressed',false)}hintTxt();tone()}
 tg.onclick=()=>mode(!on);
 $$('#mk-sw button').forEach(b=>b.onclick=()=>{cur=b.dataset.c;erase=false;er.setAttribute('aria-pressed',false);try{localStorage.setItem(CK,cur)}catch(e){}hintTxt();tone()});
 er.onclick=()=>{erase=!erase;er.setAttribute('aria-pressed',erase);hintTxt();tone()};
 $('#mk-lo').onclick=()=>{ls.hidden=false;list();$('#mk-lx').focus()};
 $('#mk-lx').onclick=()=>{ls.hidden=true;$('#mk-lo').focus()};

 /* selection: mouse marks on release, touch marks once the selection settles */
 document.addEventListener('touchstart',()=>{touch=true},{passive:true});
 document.addEventListener('mouseup',e=>{if(on&&!(e.target instanceof Element&&e.target.closest('.mk-ui')))setTimeout(fromSel,0)});
 document.addEventListener('keyup',e=>{if(on&&e.key==='Shift')fromSel()});
 document.addEventListener('selectionchange',()=>{if(!on||!touch)return;clearTimeout(selT);selT=setTimeout(fromSel,900)});

 /* clicking a mark */
 document.addEventListener('click',e=>{
  const t=e.target;if(!(t instanceof Element))return;
  if(Date.now()-just<450&&t.closest('article.ch')){e.preventDefault();e.stopPropagation();return}
  const m=t.closest('mark.hl');
  if(!m){if(!pop.hidden&&!t.closest('#mk-pop'))closePop(true);return}
  e.preventDefault();e.stopPropagation();
  if(on&&erase)del(m.dataset.id);else openPop(m.dataset.id);
 },true);

 /* note popover */
 function anchor(id){const ms=els.get(id);return ms&&ms.length?ms[ms.length-1]:null}
 function openPop(id){
  const h=H.get(id),m=anchor(id);if(!h||!m)return;
  if(popId&&popId!==id)saveNote();
  hide();noteOn=false;popId=id;nt.value=h.n;pressC($('#mk-pc'),h.c);pop.hidden=false;
  const r=m.getBoundingClientRect(),w=pop.offsetWidth,ph=pop.offsetHeight;
  let x=clamp(r.left+r.width/2-w/2,8,innerWidth-w-8),y=r.bottom+10;if(y+ph>innerHeight-8&&r.top-ph-10>8)y=r.top-ph-10;
  pop.style.left=(x+scrollX)+'px';pop.style.top=(y+scrollY)+'px';
  if(!coarse)nt.focus({preventScroll:true});
 }
 function saveNote(){clearTimeout(ntT);const h=popId&&H.get(popId);if(h&&h.n!==nt.value)set(popId,{n:nt.value.slice(0,4000)})}
 function closePop(save){if(pop.hidden)return;if(save)saveNote();const id=popId;popId=null;pop.hidden=true;return id}
 nt.addEventListener('input',()=>{clearTimeout(ntT);ntT=setTimeout(saveNote,800)});
 $$('#mk-pc button').forEach(b=>b.onclick=()=>{if(!popId)return;set(popId,{c:b.dataset.c});pressC($('#mk-pc'),b.dataset.c)});
 $('#mk-del').onclick=()=>{if(popId)del(popId)};
 $('#mk-ok').onclick=()=>closePop(true);
 document.addEventListener('keydown',e=>{if(e.key!=='Escape')return;if(!pop.hidden){const id=closePop(true),m=anchor(id);if(m)m.scrollIntoView({block:'nearest'})}else if(!ls.hidden){ls.hidden=true;$('#mk-lo').focus()}});

 /* hovering a mark with a note shows the note */
 document.addEventListener('mouseover',e=>{
  const t=e.target;if(!(t instanceof Element)||t.closest('dfn'))return;
  const m=t.closest('mark.hl');if(!m||popId===m.dataset.id)return;
  const h=H.get(m.dataset.id);if(!h||!h.n.trim())return;
  const b=document.createElement('b'),sp=document.createElement('span');b.textContent='Your note';sp.textContent=h.n;sp.style.whiteSpace='pre-wrap';
  tip.replaceChildren(b,sp);place(m);noteOn=true;
 });
 document.addEventListener('mouseout',e=>{
  if(!noteOn)return;const t=e.target,m=t instanceof Element&&t.closest('mark.hl');if(!m)return;
  const r=e.relatedTarget,n=r instanceof Element&&r.closest('mark.hl');
  if(!n||n.dataset.id!==m.dataset.id){hide();noteOn=false}
 });

 /* list of marks */
 function list(){
  const arts=$$('article.ch'),idx=id=>{const i=arts.findIndex(a=>a.id===id);return i<0?1e9:i};
  const hs=[...H.values()].sort((a,b)=>idx(a.a)-idx(b.a)||a.s-b.s);
  li.replaceChildren();
  if(!hs.length){const p=document.createElement('p');p.className='mk-none';p.textContent='No marks yet. Turn on the marker and select some text.';li.append(p)}
  let last=null;
  for(const h of hs){
   if(h.a!==last){last=h.a;const g=document.createElement('h5'),art=document.getElementById(h.a),hd=art&&art.matches('article.ch')&&art.querySelector('h3');g.textContent=hd?hd.textContent:'Other';li.append(g)}
   const b=document.createElement('button'),bar=document.createElement('i'),tx=document.createElement('span'),q=document.createElement('q');
   b.type='button';b.className='mk-it';bar.dataset.c=h.c;q.textContent=h.t.length>160?h.t.slice(0,157)+'…':h.t;tx.append(q);
   if(h.n.trim()){const n=document.createElement('em');n.textContent=h.n;tx.append(n)}
   if(lost.has(h.id)){const s=document.createElement('small');s.textContent='Not found on the page any more. Click to delete.';tx.append(s);b.onclick=()=>del(h.id)}
   else b.onclick=()=>jump(h.id);
   b.append(bar,tx);li.append(b);
  }
  clr.hidden=!hs.length;clr.textContent='Delete all marks';
 }
 function jump(id){
  const ms=els.get(id);if(!ms||!ms.length)return;
  if(innerWidth<900)ls.hidden=true;
  ms[0].scrollIntoView({block:'center'});
  $$('mark.fl').forEach(m=>m.classList.remove('fl'));ms.forEach(m=>m.classList.add('fl'));
  clearTimeout(flT);flT=setTimeout(()=>ms.forEach(m=>m.classList.remove('fl')),1600);
  setTimeout(()=>openPop(id),innerWidth<900?350:0);
 }
 clr.onclick=()=>{
  if(clr.dataset.arm!=='1'){clr.dataset.arm='1';clr.textContent=`Click again to delete all ${H.size}`;clearTimeout(clrT);clrT=setTimeout(()=>{clr.dataset.arm='';clr.textContent='Delete all marks'},3500);return}
  clr.dataset.arm='';clearTimeout(clrT);closePop(false);
  for(const id of [...H.keys()]){H.delete(id);unwrap(id);push(id)}
  lost.clear();cnt.textContent=0;list();
 };

 tone();hintTxt();render();
 window.__MK={H,els,mode,fromSel,list};
}

/* ---------- boot ---------- */
let adSet=()=>{},caLoad=()=>{},fxGo=()=>{};
[()=>sd('sdh'),()=>sd('sd'),ppb,cflow,sorter,slope,mc,bond,mm,()=>{adSet=adas()},ib,lm,dt,bf,cr,sc,()=>{caLoad=ca()},()=>{fxGo=fxw()},bop,ppp,marker].forEach(f=>{try{f()}catch(e){console.error(e)}});
$$('[data-go-ad]').forEach(b=>b.onclick=()=>{adSet(b.dataset.goAd);$('#ad').scrollIntoView({block:'center'})});
$$('[data-ca]').forEach(b=>b.onclick=()=>{caLoad(b.dataset.ca);$('#ca-o').scrollIntoView({block:'center'})});
$$('[data-fx]').forEach(b=>b.onclick=()=>fxGo(b.dataset.fx));
outs();
}
