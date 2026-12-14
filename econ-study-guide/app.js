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

/* ---------- equation flashcards ---------- */
function cards(){
 const root=$('#fc');if(!root)return;
 const GN={m1:'Module 1 · Basics',m6:'Module 6 · Money & banking',m7:'Module 7 · Inflation, jobs & debt',m8:'Module 8 · Markets & trade',m9:'Module 9 · Exchange & BOP',ae:'Past finals · National income & AE'};
 const CH={all:'All',m1:'Module 1',m6:'Module 6',m7:'Module 7',m8:'Module 8',m9:'Module 9',ae:'AE & GDP'};
 const YD='Y<sub>D</sub>',Gv=['G','Government purchases','Spending on goods and services (not transfers).'],Tn=['T<sub>n</sub>','Net tax revenue','Taxes minus program transfers.'],iD=['i·D','Debt-service payments','Interest on the debt that already exists.'];
 const D=[
 ['m1','Slope of a line','{0} = {1} ÷ {2}',[['Slope','Slope','How much y changes when x goes up by one. Negative = the line falls.'],['Δy','Rise','Change in the variable on the vertical axis.'],['Δx','Run','Change in the variable on the horizontal axis.']]],
 ['m1','Percentage change','{0} = ({1} − {2}) ÷ {2} × 100',[['%Δ','Percentage change','How much something grew or shrank, as a share of where it started.'],['new','New value','The later value.'],['old','Old value','The starting value. Always divide by this one.']]],
 ['m1','Index number','{0} = ({1} ÷ {2}) × 100',[['Index','Index number','A value shown relative to the base period, which always equals 100.'],['value','Value this period','The number for the period you care about.'],['base','Base-period value','The value in the reference period.']]],
 ['m6','Reserve ratio','{0} = {1} ÷ {2}',[['v','Reserve ratio','Share of deposits a bank holds as reserves. The target ratio is what it wants to hold.'],['R','Reserves','Cash in the vault plus deposits at the Bank of Canada.'],['D','Deposits','What the bank owes its depositors.']]],
 ['m6','Bank balance sheet','{0} = {1} + {2}',[['Assets','Assets','What the bank owns: reserves, loans, bonds.'],['Liabilities','Liabilities','What it owes, mainly customers’ deposits.'],['Capital','Capital','The owners’ stake: assets minus liabilities.']]],
 ['m6','Deposit multiplier','{0} = {1} ÷ {2}',[['ΔD','Change in deposits','New deposits created across the whole banking system.'],['ΔR','New reserves','The new cash deposit that starts the process.'],['v','Target reserve ratio','Smaller v → bigger multiplier (1 ÷ v).']]],
 ['m6','Deposit multiplier with a cash drain','{0} = {1} ÷ ({2} + {3})',[['ΔD','Change in deposits','New deposits created across the banking system.'],['ΔR','New reserves','The new cash that enters the banks.'],['v','Target reserve ratio','Share of deposits banks keep as reserves.'],['c','Cash drain ratio','Share of new money people keep as cash. Bigger c → smaller expansion.']]],
 ['m6','Money supply measures','{0} = {1} + {2}',[['M2','M2','Broader money: M1 plus savings and notice deposits at chartered banks.'],['M1','M1','Currency in circulation + demand deposits. The narrowest measure.'],['Savings deposits','Savings and notice deposits','Near money: easy to switch into spending money, but not spendable directly.']]],
 ['m6','Present value of one payment','{0} = {1} ÷ (1 + {2})<sup>{3}</sup>',[['PV','Present value','What a future payment is worth today.'],['R','Future payment','The amount you’ll receive.'],['i','Interest rate','The market rate. Higher i → lower PV.'],['T','Years away','How long until it’s paid.']]],
 ['m6','Present value of a bond','{0} = R₁/(1 + {2}) + R₂/(1 + {2})² + … + {1}/(1 + {2})<sup>{3}</sup>',[['PV','Present value','The most anyone would pay for the bond today: its equilibrium price.'],['R<sub>T</sub>','Payments','Each coupon; the last payment also includes the face value.'],['i','Market interest rate','Rates up → bond prices down.'],['T','Maturity','Years until the final payment.']]],
 ['m6','Money demand','{0} = {0}({1}, {2}, {3})',[['M<sub>D</sub>','Money demand','Wealth people want to hold as money rather than bonds (liquidity preference).'],['i','Interest rate','Higher i → hold less money, since bonds pay more.'],['Y','Real income','More transactions → hold more money.'],['P','Price level','Higher prices → need more money.']]],
 ['m6','Money market equilibrium','{0} = {1}',[['M<sub>S</sub>','Money supply','Set by the Bank of Canada and the banks. Vertical on the graph.'],['M<sub>D</sub>','Money demand','Slopes down against the interest rate. The rate adjusts until the two are equal.']]],
 ['m6','Real interest rate','{0} ≈ {1} − {2}',[['r','Real interest rate','The return after inflation: what borrowing really costs.'],['i','Nominal interest rate','The rate banks quote.'],['π','Inflation rate','How fast prices are rising.']]],
 ['m7','Unemployment rate','{0} = {1} ÷ {2} × 100',[['u','Unemployment rate','Share of the labour force without a job.'],['U','Unemployed','People without a job who are looking for one.'],['LF','Labour force','Employed + unemployed.']]],
 ['m7','Participation rate','{0} = {1} ÷ {2} × 100',[['Participation','Participation rate','Share of working-age people who are in the labour force.'],['LF','Labour force','Employed + unemployed.'],['Pop','Working-age population','Everyone 15 and older.']]],
 ['m7','Types of unemployment','{0} = {1} + {2} + {3}',[['u','Total unemployment','All of it. At Y = Y* it equals the NAIRU.'],['Frictional','Frictional','People between jobs or still searching. There’s always some.'],['Structural','Structural','Skills or location don’t match the jobs available.'],['Cyclical','Cyclical','Caused by a recessionary gap. Zero at Y*. NAIRU = frictional + structural.']]],
 ['m7','Wage changes','{0} = {1} + {2}',[['ΔW','Change in money wages','How fast nominal wages rise.'],['Gap effect','Output-gap effect','An inflationary gap pushes wages up; a recessionary gap pulls them down.'],['Expectations','Expectations effect','Wages rise with the inflation people expect.']]],
 ['m7','Inflation in three parts','{0} = {1} + {2} + {3}',[['π','Actual inflation','How fast the price level is rising.'],['Gap','Output-gap inflation','Demand pressure: positive when Y > Y*.'],['Expected','Expected inflation','Built in through wage deals and price setting.'],['Shock','Supply-shock inflation','One-off cost jumps, like an oil price spike.']]],
 ['m7','Sacrifice ratio','{0} = {1} ÷ {2}',[['Ratio','Sacrifice ratio','Output lost per point of inflation removed.'],['Lost GDP','Cumulative lost real GDP','Total output given up while bringing inflation down, as % of Y*.'],['Δπ','Drop in inflation','Percentage points inflation fell.']]],
 ['m7','Government budget constraint','{0} + {1} = {2} + {3}',[Gv,iD,Tn,['Borrowing','Borrowing','New bonds sold to cover the gap.']]],
 ['m7','Budget deficit','{0} = {1} = ({2} + {3}) − {4}',[['Deficit','Budget deficit','Spending minus revenue. Negative = surplus.'],['ΔD','Change in debt','Each deficit adds to the stock of debt.'],Gv,iD,Tn]],
 ['m7','Primary deficit','{0} = {1} − {2}',[['Primary','Primary deficit','Today’s program choices, leaving out interest on past debt.'],Gv,Tn]],
 ['m7','Debt-to-GDP dynamics','{0} = {1} + ({2} − {3}) × {4}',[['Δd','Change in debt-to-GDP','Positive = the debt burden is growing.'],['x','Primary deficit','As a share of GDP.'],['r','Real interest rate','On government bonds.'],['g','Real GDP growth','Faster growth shrinks the ratio.'],['d','Debt-to-GDP ratio','Debt ÷ GDP.']]],
 ['m8','Market equilibrium','{0} = {1} at {2}*',[['Q<sub>D</sub>','Quantity demanded','How much buyers want at price P. Falls as P rises.'],['Q<sub>S</sub>','Quantity supplied','How much sellers offer at price P. Rises with P.'],['P','Price','At the equilibrium price P* the two match: no shortage, no surplus.']]],
 ['m8','Opportunity cost, output method','{0} = {1} ÷ {2}',[['OC<sub>X</sub>','Opportunity cost of X','Units of Y given up to make one more X.'],['Q<sub>Y</sub>','Output of Y','How much Y the input makes (e.g. 4 fish a day).'],['Q<sub>X</sub>','Output of X','How much X the same input makes.']]],
 ['m8','Opportunity cost, input method','{0} = {1} ÷ {2}',[['OC<sub>X</sub>','Opportunity cost of X','Units of Y given up to make one more X.'],['In<sub>X</sub>','Input per unit of X','Hours (or resources) needed to make one X.'],['In<sub>Y</sub>','Input per unit of Y','Hours needed to make one Y.']]],
 ['m9','Balance of payments','{0} = {1} + {2} = 0',[['BOP','Balance of payments','Every payment between Canada and the world. Always sums to zero.'],['CA','Current account','Trade in goods and services, plus investment income and transfers.'],['KA','Capital account','Trade in assets: bonds, shares, firms, property.']]],
 ['m9','Current account and saving','{0} = ({1} − {2}) + ({3} − {4})',[['CA','Current account balance','Positive = surplus. A deficit means borrowing from abroad.'],['S','Private saving','Household and business saving.'],['I','Investment','Spending on new capital.'],['T','Net tax revenue','Taxes minus transfers. T − G is public saving.'],Gv]],
 ['m9','Purchasing power parity','{0} = {1} ÷ {2}',[['e','PPP exchange rate','C$ per unit of foreign currency that makes the same basket cost the same in both countries.'],['P<sub>C</sub>','Canadian price level','The basket’s price in Canada, in C$.'],['P<sub>E</sub>','Foreign price level','The basket’s price abroad, e.g. in euros.']]],
 ['ae','GDP, expenditure side','{0} = {1} + {2} + {3} + ({4} − {5})',[['GDP','Gross domestic product','Market value of all final goods and services made in the country in a year.'],['C','Consumption','Household spending on goods and services.'],['I','Investment','Spending on new capital, new housing and inventories.'],Gv,['X','Exports','Domestic output bought by foreigners.'],['IM','Imports','Foreign output bought here. Subtracted because it isn’t made here.']]],
 ['ae','GDP, income side','{0} = {1} + {2} + {3} + {4} + {5}',[['GDP','Gross domestic product','Same total as the expenditure side: every dollar spent is someone’s income.'],['W','Wages and salaries','Payments to labour.'],['Int','Interest and investment income','Payments to lenders and owners of capital.'],['Π','Business profits','What’s left for firm owners.'],['Dep','Depreciation','Capital used up in production.'],['T<sub>ind</sub>','Indirect taxes less subsidies','Sales taxes like GST, minus subsidies to firms.']]],
 ['ae','Value added','{0} = {1} − {2}',[['VA','Value added','What a firm adds to output. GDP = the sum of everyone’s value added.'],['Revenue','Revenue','The value of the firm’s output.'],['Inputs','Intermediate goods','What it bought from other firms, like imported bananas.']]],
 ['ae','Nominal GDP','{0} = Σ ({1} × {2})',[['GDP<sub>nom</sub>','Nominal GDP','Output valued at that same year’s prices.'],['P','Price','This year’s price of each good.'],['Q','Quantity','This year’s quantity of each good.']]],
 ['ae','GDP deflator','{0} = ({1} ÷ {2}) × 100',[['Deflator','GDP deflator','A price index for everything in GDP. Base year = 100.'],['GDP<sub>nom</sub>','Nominal GDP','Output at current prices.'],['GDP<sub>real</sub>','Real GDP','Output at base-year prices. Changes only when quantities change.']]],
 ['ae','Disposable income','{0} = {1} − {2}',[[YD,'Disposable income','What households have left to spend or save.'],['Y','National income','Total income (= real GDP in the simple model).'],['T','Net taxes','Taxes minus transfers.']]],
 ['ae','Consumption function','{0} = {1} + {2} × {3}',[['C','Desired consumption','What households plan to spend.'],['a','Autonomous consumption','Spending even at zero income. Moves with wealth, interest rates and expectations.'],['MPC','Marginal propensity to consume','Share of each extra dollar of disposable income that gets spent.'],[YD,'Disposable income','Income after net taxes.']]],
 ['ae','Saving','{0} = {1} − {2}',[['S','Desired saving','The part of disposable income not spent.'],[YD,'Disposable income','Income after net taxes.'],['C','Desired consumption','What households plan to spend.']]],
 ['ae','MPC and MPS','{0} = {1} ÷ {2}, &nbsp;{3} = 1 − {0}',[['MPC','Marginal propensity to consume','Share of each extra dollar of disposable income spent. Slope of the consumption function.'],['ΔC','Change in consumption','How much spending moves.'],['Δ'+YD,'Change in disposable income','The extra income.'],['MPS','Marginal propensity to save','Share of each extra dollar saved. MPC + MPS = 1.']]],
 ['ae','Average propensity to consume','{0} = {1} ÷ {2}',[['APC','Average propensity to consume','Share of total income spent. Equals 1 where C crosses the 45° line.'],['C','Consumption','Total desired consumption.'],[YD,'Disposable income','Total disposable income.']]],
 ['ae','Net tax function','{0} = {1} × {2}',[['T','Net tax revenue','Taxes minus transfers.'],['t','Net tax rate','Share of each extra dollar of income collected (0.2 = 20¢ per $1).'],['Y','National income','Total income.']]],
 ['ae','Import function','{0} = {1} × {2}',[['IM','Imports','Spending on foreign goods.'],['m','Marginal propensity to import','Share of each extra dollar of income spent on imports.'],['Y','National income','Higher Y → more imports.']]],
 ['ae','Net exports','{0} = {1} − {2}',[['NX','Net exports','The trade balance. Falls as domestic income rises.'],['X','Exports','Set by foreign income and the exchange rate (autonomous).'],['IM','Imports','IM = mY, so it rises with domestic income.']]],
 ['ae','Aggregate expenditure','{0} = {1} + {2} + {3} + {4}',[['AE','Aggregate expenditure','Total desired spending at each level of income.'],['C','Consumption','Rises with income.'],['I','Investment','Autonomous in the simple model; falls when interest rates rise.'],Gv,['NX','Net exports','X − IM.']]],
 ['ae','Macro equilibrium','{0} = {1}',[['Y','Actual national income','What’s produced.'],['AE','Desired aggregate expenditure','What people want to buy. If AE > Y, inventories fall and output rises.']]],
 ['ae','Marginal propensity to spend','{0} = {1}(1 − {2}) − {3}',[['z','Marginal propensity to spend','Share of each extra dollar of income spent on domestic output. Slope of AE.'],['MPC','Marginal propensity to consume','Out of disposable income.'],['t','Net tax rate','Takes a slice of every extra dollar.'],['m','Marginal propensity to import','Spending that leaks abroad.']]],
 ['ae','Simple multiplier','{0} = {1} ÷ {2} = 1 ÷ (1 − {3})',[['Multiplier','Simple multiplier','How much equilibrium income changes per $1 change in autonomous spending.'],['ΔY','Change in equilibrium income','The total effect.'],['ΔA','Change in autonomous spending','The first push: I, G, X or autonomous C.'],['z','Marginal propensity to spend','Bigger z → bigger multiplier.']]],
 ['ae','Output gap','{0} = {1} − {2}',[['Gap','Output gap','Positive = inflationary gap. Negative = recessionary gap.'],['Y','Actual real GDP','What the economy is producing now.'],['Y*','Potential output','Output with unemployment at the NAIRU.']]],
 ['ae','National saving','{0} = {1} + ({2} − {3})',[['NS','National saving','Funds available for investment.'],['S<sub>p</sub>','Private saving','Household and business saving.'],['T','Net tax revenue','T − G is public (government) saving.'],Gv]],
 ['ae','Labour productivity','{0} = {1} ÷ {2}',[['Productivity','Labour productivity','Output per unit of labour.'],['Real GDP','Real GDP','Total output.'],['Hours','Hours worked','Or the number of workers.']]],
 ];
 root.innerHTML=`<div class="fc-top"><div class="bar fc-g" role="group" aria-label="Topic">${Object.keys(CH).map(k=>`<button type="button" class="b sm" data-g="${k}" aria-pressed="${k==='all'}">${CH[k]}</button>`).join('')}</div><button type="button" class="b sm fc-sh">Shuffle</button></div>
<div class="fc-vp" aria-roledescription="carousel" aria-label="Equation flashcards"><div class="fc-tr"></div></div>
<div class="fc-nav"><button type="button" class="b fc-pv" aria-label="Previous card">‹ Prev</button><div class="fc-pg"><output class="fc-n" aria-live="polite"></output><span class="fc-bar"><i></i></span></div><button type="button" class="b fc-nx" aria-label="Next card">Next ›</button></div>`;
 const vp=$('.fc-vp',root),tr=$('.fc-tr',root),out=$('.fc-n',root),pb=$('.fc-bar i',root);
 let deck=D.slice(),i=0,slides=[];
 const slide=(c,k)=>{
  const[g,name,eq,vs]=c;
  const e=eq.replace(/\{(\d)\}/g,(m,n)=>`<var data-i="${n}">${vs[n][0]}</var>`);
  return`<div class="fc-s" role="group" aria-roledescription="slide" aria-label="${k+1} of ${deck.length}"><div class="fc-c">
<div class="fc-h"><span class="fc-tag">${GN[g]}</span><button type="button" class="b sm fc-all">Flip all</button></div>
<p class="fc-lb">Name <span>· hover or tap to reveal</span></p>
<button type="button" class="fc-nm" title="Hover or tap to reveal"><span>${name}</span></button>
<div class="fc-eq">${e}</div>
<p class="fc-lb">Variables <span>· tap to flip</span></p>
<div class="fc-vs">${vs.map((v,n)=>`<button type="button" class="fv" data-i="${n}" aria-pressed="false"><span class="fv-i"><span class="fv-f">${v[0]}</span><span class="fv-b"><b>${v[1]}</b>${v[2]}</span></span></button>`).join('')}</div>
</div></div>`;
 };
 const ro=new ResizeObserver(()=>{if(slides[i])vp.style.height=slides[i].offsetHeight+'px'});
 function fresh(s){if(!s)return;$$('.fv',s).forEach(f=>f.setAttribute('aria-pressed','false'));$('.fc-nm',s).classList.remove('on');$('.fc-all',s).textContent='Flip all'}
 function go(n,instant){
  if(!deck.length)return;
  const prev=slides[i];i=(n+deck.length)%deck.length;
  if(prev&&prev!==slides[i])setTimeout(()=>fresh(prev),350);
  tr.classList.toggle('now',!!instant);
  tr.style.transform=`translateX(${-100*i}%)`;
  slides.forEach((s,k)=>{const on=k===i;s.inert=!on;s.setAttribute('aria-hidden',String(!on))});
  out.textContent=`${i+1} / ${deck.length}`;pb.style.width=((i+1)/deck.length*100)+'%';
  ro.disconnect();ro.observe(slides[i]);vp.style.height=slides[i].offsetHeight+'px';
 }
 function render(){tr.innerHTML=deck.map(slide).join('');slides=$$('.fc-s',tr);i=0;go(0,true)}
 render();
 $('.fc-pv',root).onclick=()=>go(i-1);$('.fc-nx',root).onclick=()=>go(i+1);
 $('.fc-sh',root).onclick=()=>{for(let k=deck.length-1;k>0;k--){const j=Math.floor(Math.random()*(k+1));[deck[k],deck[j]]=[deck[j],deck[k]]}render()};
 $('.fc-g',root).onclick=e=>{const b=e.target.closest('button');if(!b)return;$$('.fc-g button',root).forEach(o=>o.setAttribute('aria-pressed',String(o===b)));const g=b.dataset.g;deck=D.filter(c=>g==='all'||c[0]===g);render()};
 tr.addEventListener('click',e=>{
  const f=e.target.closest('.fv'),nm=e.target.closest('.fc-nm'),all=e.target.closest('.fc-all');
  if(f)f.setAttribute('aria-pressed',String(f.getAttribute('aria-pressed')!=='true'));
  else if(nm)nm.classList.toggle('on');
  else if(all){const s=all.closest('.fc-s'),fs=$$('.fv',s),flip=fs.some(x=>x.getAttribute('aria-pressed')!=='true');fs.forEach(x=>x.setAttribute('aria-pressed',String(flip)));all.textContent=flip?'Unflip all':'Flip all'}
 });
 const hi=(e,on)=>{const f=e.target.closest&&e.target.closest('.fv');if(!f)return;$$(`.fc-eq var[data-i="${f.dataset.i}"]`,f.closest('.fc-s')).forEach(x=>x.classList.toggle('hi',on))};
 tr.addEventListener('pointerover',e=>hi(e,true));tr.addEventListener('pointerout',e=>hi(e,false));
 tr.addEventListener('focusin',e=>hi(e,true));tr.addEventListener('focusout',e=>hi(e,false));
 root.addEventListener('keydown',e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();go(i+(e.key==='ArrowRight'?1:-1));const b=$('.fc-nm',slides[i]);if(root.contains(document.activeElement)&&document.activeElement.closest('.fc-s'))b.focus({preventScroll:true})}});
 vp.addEventListener('scroll',()=>{if(vp.scrollLeft)vp.scrollLeft=0});
 let sx=null,sy=0,swiped=false;
 vp.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse')return;sx=e.clientX;sy=e.clientY;swiped=false});
 vp.addEventListener('pointercancel',()=>{sx=null});
 vp.addEventListener('pointerup',e=>{if(sx==null)return;const dx=e.clientX-sx,dy=e.clientY-sy;sx=null;if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.4){swiped=true;go(i+(dx<0?1:-1))}});
 vp.addEventListener('click',e=>{if(swiped){e.stopPropagation();e.preventDefault();swiped=false}},true);
}
/* ---------- page tabs & past exams ---------- */
let tabGo=()=>{};
function tabFor(el){const t=el&&el.closest('[data-tab]');if(t&&t.hidden)tabGo(t.dataset.tab,true)}
function exams(){
 const tabs=$('#tabs');if(!tabs)return;
 const L='ABCDE',SK='econ-exam-',pos={},keys=new Map();let cur='guide';
 const top=y=>scrollTo({top:y,behavior:'instant'});
 function go(t,keep){
  if(!$('[data-tab="'+t+'"]'))t='guide';
  if(t!==cur){pos[cur]=scrollY;$$('[data-tab]').forEach(e=>e.hidden=e.dataset.tab!==t);cur=t;if(!keep)top(pos[t]||0)}
  $$('a',tabs).forEach(a=>a.dataset.t===t?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));
  const h=location.hash;
  if(t!=='guide'?h!=='#exam-'+t:h.startsWith('#exam-'))try{history.replaceState(null,'',t==='guide'?'#guide':'#exam-'+t)}catch(e){}
  hide();
 }
 tabGo=go;
 function route(){
  const h=decodeURIComponent(location.hash.slice(1));
  if(h.startsWith('exam-')||h==='guide'){const t=h==='guide'?h:h.slice(5);if(t===cur)top(0);return go(t)}
  const el=h&&document.getElementById(h),t=el&&el.closest('[data-tab]');
  if(t&&t.hidden){go(t.dataset.tab,true);el.scrollIntoView()}
 }
 addEventListener('hashchange',route);
 tabs.addEventListener('click',e=>{const a=e.target.closest('a');if(a&&a.dataset.t===cur&&location.hash===a.getAttribute('href')){e.preventDefault();top(0)}});

 const unpack=x=>{
  if(!keys.has(x.id)){const k='econ112:'+x.id,b=atob(x.k),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i)^k.charCodeAt(i%k.length);keys.set(x.id,JSON.parse(new TextDecoder().decode(u)))}
  return keys.get(x.id);
 };
 const mk=(n,s)=>n+(n===1?' mark':' marks');
 const fmt=v=>(Math.round(v*10)/10).toString();

 for(const x of window.EXAMS||[]){
  const sec=document.getElementById('exam-'+x.id);if(!sec)continue;
  const id=x.id,N=x.mc.length;
  let st={a:Array(N).fill(null),w:{},m:{},s:false};
  try{const o=JSON.parse(localStorage.getItem(SK+id));if(o&&Array.isArray(o.a)&&o.a.length===N)st=Object.assign(st,o)}catch(e){}
  const save=()=>{try{localStorage.setItem(SK+id,JSON.stringify(st))}catch(e){}};

  let h=`<div class="wrap xw"><p class="xk">ECON 112 · Final exam</p><h2>${x.t}</h2>
<p class="lede">Part A: 40 multiple choice, 1.5 marks each (60). Part B: true, false or uncertain, answer any 4 of 6 (20). Part C: problem solving (20). The answer key stays hidden until you submit. Part A is marked for you; for B and C you compare with the model answers and mark yourself.</p>
<div class="xbar nx"><output class="xc"></output><button type="button" class="b go xsub">Submit</button></div>
<div class="res nx" hidden></div>
<h3>Part A · Multiple choice</h3><ol class="xq">`;
  x.mc.forEach((q,i)=>{
   h+=`<li id="${id}-q${i+1}"><div class="qh"><span class="qn">${i+1}</span><span class="qm">1.5 marks</span></div>${q.q}<ul class="op">`
    +q.o.map((o,j)=>`<li><label><input type="radio" name="${id}-${i}" value="${j}"><b>${L[j]}</b><span>${o}</span></label></li>`).join('')
    +`</ul><div class="xp nx" hidden></div></li>`;
  });
  h+=`</ol><h3>Part B · True, false or uncertain</h3><p class="ex">Explain why each statement is true, false or uncertain. Use diagrams or numbers where they help; the explanation earns the marks. Answer any four (5 marks each); your best four count.</p>`;
  x.b.forEach((q,i)=>{h+=`<div class="wq" id="${id}-b${i+1}"><p class="wqh"><b>B${i+1}</b> <span class="qm">· 5 marks</span></p>${q}<textarea data-k="b${i}" rows="4" placeholder="Your answer (optional, saved in this browser)" aria-label="Your answer to B${i+1}"></textarea><div class="ma nx" hidden></div></div>`});
  h+=`<h3>Part C · Problem solving</h3><p class="ex">Answer every part and show your steps. 20 marks.</p>`;
  let let_=0;
  x.c.forEach((q,i)=>{
   if(q.h){let_=0;h+=`<div class="wch">${q.h}</div>`}
   const lab=q.h||!/^<b>C\d/.test(q.q)?'('+'abcdefgh'[let_++]+') ':'';
   h+=`<div class="wq" id="${id}-c${i+1}"><p class="wqh">${lab?'<b>'+lab+'</b>':''}<span class="qm">${lab?'· ':''}${mk(q.m)}</span></p>${q.q.startsWith('<')&&!q.q.startsWith('<b>')?q.q:'<p>'+q.q+'</p>'}<textarea data-k="c${i}" rows="4" placeholder="Your answer (optional, saved in this browser)" aria-label="Your answer"></textarea><div class="ma nx" hidden></div></div>`;
  });
  h+=`<div class="xend nx"><button type="button" class="b go xsub">Submit</button><output class="xc"></output></div></div>`;
  sec.innerHTML=h;
  $$('.ximg',sec).forEach(m=>m.style.setProperty('--w',m.getAttribute('width')));

  const radios=$$('input[type=radio]',sec),subs=$$('.xsub',sec),outs=$$('.xc',sec),res=$('.res',sec);
  const qli=i=>document.getElementById(id+'-q'+(i+1));
  let armT=0;
  function bar(){
   const n=st.a.filter(v=>v!=null).length;
   if(!st.s)outs.forEach(o=>o.innerHTML=`<b>${n}</b> of ${N} answered`);
   else{const s=score();outs.forEach(o=>o.innerHTML=`<b>${s.right}/${N}</b> right · <b>${fmt(s.tot)}</b> / 100 so far`)}
   subs.forEach(b=>{b.classList.remove('arm');b.textContent=st.s?'Retake':'Submit';b.classList.toggle('go',!st.s)});
  }
  function score(){
   const K=unpack(x);let right=0;st.a.forEach((v,i)=>{if(v===K.a[i])right++});
   const num=k=>{const v=st.m[k];return v===''||v==null?null:+v};
   const bm=x.b.map((_,i)=>num('b'+i)).filter(v=>v!=null).sort((a,b)=>b-a).slice(0,4);
   const cm=x.c.map((_,i)=>num('c'+i));
   const B=bm.reduce((a,b)=>a+b,0),C=cm.reduce((a,b)=>a+(b||0),0);
   return{right,mc:right*60/N,B,bn:bm.length,C,cn:cm.filter(v=>v!=null).length,tot:right*60/N+B+C};
  }
  function card(){
   const s=score(),K=unpack(x);
   const left=(4-s.bn>0?1:0)+(s.cn<x.c.length?1:0);
   res.innerHTML=`<p class="rk">Your score</p><p class="big">${fmt(s.tot)}<small> / 100</small></p>
<div class="rrow"><div><b>Multiple choice</b>${s.right} of ${N} right → ${fmt(s.mc)} / 60</div><div><b>Part B</b>${s.bn?fmt(s.B)+' / 20 (best '+Math.min(4,s.bn)+')':'Not marked yet'}</div><div><b>Part C</b>${s.cn?fmt(s.C)+' / 20 ('+s.cn+' of '+x.c.length+' parts marked)':'Not marked yet'}</div></div>
<div class="qgrid">${st.a.map((v,i)=>`<a href="#${id}-q${i+1}" class="${v==null?'na':v===K.a[i]?'ok':'no'}" aria-label="Question ${i+1}: ${v==null?'blank':v===K.a[i]?'right':'wrong'}">${i+1}</a>`).join('')}</div>
<p class="ex">${left?'Parts B and C count once you mark them yourself: read each model answer and pick your mark under it. ':''}Tap a number to jump to that question.</p>
<div class="bar"><a class="b sm" href="#${id}-b1">Go to Part B</a><a class="b sm" href="#${id}-c1">Go to Part C</a></div>`;
   res.hidden=false;
  }
  function reveal(){
   const K=unpack(x);
   sec.classList.add('done');
   x.mc.forEach((q,i)=>{
    const li=qli(i),a=K.a[i],u=st.a[i],ok=u===a;
    $$('.op label',li).forEach((l,j)=>{
     l.classList.toggle('ok',j===a);l.classList.toggle('no',j===u&&!ok);
     const t=$('.tg',l);if(t)t.remove();
     if(j===a||j===u){const e=document.createElement('em');e.className='tg';e.textContent=j===a?(ok?'Your answer ✓':'Correct'):'Your answer';$('span',l).append(e)}
    });
    const xp=$('.xp',li);xp.classList.toggle('no',!ok);
    xp.innerHTML=(ok?'<b class="r">Right.</b> ':u==null?`<b class="w">Left blank. Answer: ${L[a]}.</b> `:`<b class="w">Answer: ${L[a]}.</b> `)+K.x[i];xp.hidden=false;
   });
   radios.forEach(r=>r.disabled=true);
   const wq=(k,html,max)=>{
    const box=$(`textarea[data-k="${k}"]`,sec).nextElementSibling;
    box.innerHTML=`<h5>Model answer</h5>${html}<label class="smk">Your mark <select data-k="${k}"><option value="">–</option>${Array.from({length:max+1},(_,v)=>`<option${st.m[k]!=null&&+st.m[k]===v&&st.m[k]!==''?' selected':''}>${v}</option>`).join('')}</select> / ${max}</label>`;
    box.hidden=false;
   };
   x.b.forEach((_,i)=>wq('b'+i,K.b[i],5));
   x.c.forEach((q,i)=>wq('c'+i,K.c[i],q.m));
   card();bar();
  }
  function reset(){
   st={a:Array(N).fill(null),w:{},m:{},s:false};save();
   sec.classList.remove('done');
   radios.forEach(r=>{r.disabled=false;r.checked=false});
   $$('.op label',sec).forEach(l=>{l.classList.remove('ok','no','sel');const t=$('.tg',l);if(t)t.remove()});
   $$('.xp,.ma',sec).forEach(d=>{d.hidden=true;d.replaceChildren()});
   $$('textarea',sec).forEach(t=>t.value='');
   res.hidden=true;res.replaceChildren();bar();
  }
  sec.addEventListener('change',e=>{
   const r=e.target;
   if(r.type==='radio'&&!st.s){const i=+r.name.split('-')[1];st.a[i]=+r.value;$$(`input[name="${r.name}"]`,sec).forEach(o=>o.closest('label').classList.toggle('sel',o.checked));save();bar()}
   else if(r.tagName==='SELECT'){st.m[r.dataset.k]=r.value;save();card();bar()}
  });
  let wT=0;
  sec.addEventListener('input',e=>{const t=e.target;if(t.tagName==='TEXTAREA'){st.w[t.dataset.k]=t.value;clearTimeout(wT);wT=setTimeout(save,300)}});
  subs.forEach(b=>b.onclick=()=>{
   const blank=st.a.filter(v=>v==null).length;
   if(b.dataset.arm!=='1'&&(st.s||blank)){
    subs.forEach(o=>{o.dataset.arm='';o.classList.remove('arm')});
    b.dataset.arm='1';b.classList.add('arm');b.textContent=st.s?'Clear all and retake?':`${blank} blank. Submit?`;
    clearTimeout(armT);armT=setTimeout(()=>{b.dataset.arm='';bar()},4000);return;
   }
   clearTimeout(armT);b.dataset.arm='';
   if(st.s){reset();top(sec.offsetTop)}
   else{st.s=true;save();reveal();res.scrollIntoView({block:'start'})}
  });
  // restore
  st.a.forEach((v,i)=>{if(v==null)return;const r=$(`input[name="${id}-${i}"][value="${v}"]`,sec);if(r){r.checked=true;r.closest('label').classList.add('sel')}});
  $$('textarea',sec).forEach(t=>{const v=st.w[t.dataset.k];if(v)t.value=v});
  if(st.s)reveal();else bar();
 }
 route();
}
function acrF(){
 const f=$('#acr-f');if(!f)return;const it=$$('#acr .acr>div'),none=$('#acr-none');
 f.addEventListener('input',()=>{const q=f.value.trim().toLowerCase();let n=0;it.forEach(d=>{const m=!q||d.textContent.toLowerCase().includes(q);d.hidden=!m;if(m)n++});$$('#acr .acr').forEach(l=>{l.hidden=!$$(':scope>div:not([hidden])',l).length;l.previousElementSibling.hidden=l.hidden});none.hidden=n>0});
}

/* ---------- marker, highlighter & notes ---------- */
function marker(){
 const HEX={y:'#ffe066',g:'#93eba9',p:'#ffa3c4',b:'#a6dcff',o:'#ffbf7a',r:'#ff6b6b',v:'#c9a2ff',w:'#ffffff'};
 const SIZE={s:3,m:6,l:12},NS='http://www.w3.org/2000/svg';
 const EX='figure,svg,button,input,select,textarea,output,label,.mk-ui,.nx',TX='article.ch,section.exam';
 const BLK=/^(UL|OL|TABLE|TBODY|THEAD|TFOOT|TR|DL|DETAILS|SECTION|ARTICLE|DIV|ASIDE|FIGURE|NAV|MAIN)$/;
 const SCOPE='article.ch[id],main>section[id],header.hero,footer,section.exam[id]',CAND='h1,h2,h3,h4,h5,p,li,figure,table,summary,dl,.steps,.chips';
 const LK='econ-marks-v1',PK='econ-marker-prefs';
 const H=new Map(),els=new Map(),ink=new Map(),geo=new Map(),lost=new Set(),pend=new Set(),fingers=new Map(),undo=[];
 const tg=$('#mk-t'),pan=$('#mk-p'),cnt=$('#mk-n'),hint=$('#mk-h'),st=$('#mk-st'),un=$('#mk-un'),cap=$('#mk-cap'),svg=$('#mk-ink'),szr=$('#mk-sz');
 const pop=$('#mk-pop'),nt=$('#mk-nt'),ls=$('#mk-ls'),li=$('#mk-li'),clr=$('#mk-clr'),TOOLS=$$('#mk-tl button');
 const coarse=matchMedia('(pointer:coarse)').matches;
 let tool='off',last='pen',cur='y',size='m',col=null,touch=false,just=0,popId=null,noteOn=false,selT,ntT,clrT,flT,chain=Promise.resolve(),busy=null,stroke=null,two=null,erased=null;
 try{const o=JSON.parse(localStorage.getItem(PK))||{};if(HEX[o.c])cur=o.c;if(SIZE[o.z])size=o.z;if(o.t==='pen'||o.t==='hl')last=o.t}catch(e){}
 const prefs=()=>{try{localStorage.setItem(PK,JSON.stringify({c:cur,z:size,t:last}))}catch(e){}};
 const r1=v=>Math.round(v*10)/10,uid=k=>k+Date.now().toString(36)+Math.random().toString(36).slice(2,7);

 /* data: y:'d' is a drawn stroke, anything else is a text highlight */
 function clean(o){
  if(!o||typeof o!=='object')return null;
  const id=String(o.id||'');if(!/^[\w.~:@+-]{1,64}$/.test(id))return null;
  const c=HEX[o.c]?o.c:'y',ts=+o.ts||0,sy=!!o.sy;
  if(o.y==='d'){
   const a=String(o.a||''),w=+o.w,z=+o.z,p=Array.isArray(o.p)?o.p.slice(0,4000).map(Number):[];
   if(!/^[\w-]{1,40}:-?\d{1,5}$/.test(a)||!(w>0&&w<1e5)||!(z>=1&&z<=40)||p.length<2||p.length%2||!p.every(Number.isFinite))return null;
   const d={id,y:'d',a,w,z,c,p,ts,sy},ta=String(o.ta||''),to=+o.o;
   if(/^[\w-]{1,24}$/.test(ta)&&Number.isInteger(to)&&to>=0){d.ta=ta;d.o=to;d.dx=Number.isFinite(+o.dx)?+o.dx:0;d.dy=Number.isFinite(+o.dy)?+o.dy:0}
   return d;
  }
  const s=+o.s,e=+o.e;
  if(!Number.isInteger(s)||!Number.isInteger(e)||s<0||e<=s)return null;
  return{id,y:'h',a:String(o.a||'').slice(0,24),s,e,t:String(o.t||'').slice(0,3000),c,n:String(o.n||'').slice(0,4000),ts,sy};
 }
 const body=h=>h.y==='d'?Object.assign({y:'d',a:h.a,w:h.w,z:h.z,c:h.c,p:h.p,ts:h.ts},h.ta?{ta:h.ta,o:h.o,dx:h.dx,dy:h.dy}:{}):{a:h.a,s:h.s,e:h.e,t:h.t,c:h.c,n:h.n,ts:h.ts};
 const saveLocal=()=>{try{localStorage.setItem(LK,JSON.stringify([...H.values()]))}catch(e){}};
 try{(JSON.parse(localStorage.getItem(LK))||[]).forEach(o=>{const h=clean(o);if(h)H.set(h.id,h)})}catch(e){}

 /* text highlights: positions inside a chapter, skipping figures and controls */
 const tnodes=root=>{const w=document.createTreeWalker(root,5,{acceptNode:n=>n.nodeType===1?(n.matches(EX)?2:3):1}),a=[];let n;while(n=w.nextNode())a.push(n);return a};
 function off(root,ns,c,o){const r=document.createRange();r.setStart(c,o);let a=0;for(const t of ns){if(t===c)return a+o;if(r.comparePoint(t,0)>=0)return a;a+=t.length}return a}
 function nearest(full,t,s){let best=-1,i=full.indexOf(t);while(i>=0){if(best<0||Math.abs(i-s)<Math.abs(best-s))best=i;i=full.indexOf(t,i+1)}return best}
 function wrap(h){
  const root=document.getElementById(h.a);if(!root||!root.matches(TX))return false;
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

 /* drawings: each stroke is pinned to the nearest paragraph, heading or figure, so it moves with the page */
 function pathD(p){if(p.length<4)return`M${p[0]},${p[1]}l0,0`;let s=`M${p[0]},${p[1]}`;for(let i=2;i<p.length-2;i+=2)s+=`Q${p[i]},${p[i+1]} ${r1((p[i]+p[i+2])/2)},${r1((p[i+1]+p[i+3])/2)}`;return s+`L${p[p.length-2]},${p[p.length-1]}`}
 function bbox(p){let a=Infinity,b=Infinity,c=-Infinity,d=-Infinity;for(let i=0;i<p.length;i+=2){a=Math.min(a,p[i]);c=Math.max(c,p[i]);b=Math.min(b,p[i+1]);d=Math.max(d,p[i+1])}return[a,b,c,d]}
 const scopeKey=sc=>sc.id||sc.tagName.toLowerCase();
 function scopeOf(k){const sc=k==='header'?$('header.hero'):k==='footer'?$('footer'):document.getElementById(k);return sc&&sc.matches(SCOPE)?sc:null}
 function anchorEl(a){const i=a.lastIndexOf(':'),sc=scopeOf(a.slice(0,i)),n=+a.slice(i+1);return!sc?null:n<0?sc:cands(sc)[n]||null}
 const cands=sc=>$$(CAND,sc).filter(e=>!e.closest('.nx'));
 function pickAnchor(cx,cy){
  let best=null,bd=Infinity,ba=Infinity;
  for(const el of $$(CAND)){
   if(!el.closest(SCOPE)||el.closest('.mk-ui,.nx'))continue;
   const r=el.getBoundingClientRect();if(!r.width||!r.height)continue;
   const dx=Math.max(r.left-cx,0,cx-r.right),dy=Math.max(r.top-cy,0,cy-r.bottom),d=dx*dx+dy*dy,ar=r.width*r.height;
   if(d<bd||(d===bd&&ar<ba)){best=el;bd=d;ba=ar}
  }
  if(!best)return null;const sc=best.closest(SCOPE);
  return{el:best,a:scopeKey(sc)+':'+cands(sc).indexOf(best)};
 }
 /* a stroke over text is pinned to the letter under its middle, so it follows the word when lines re-wrap */
 function textOf(ta,cache){
  let c=cache.get(ta);if(c!==undefined)return c;
  const root=document.getElementById(ta);c=null;
  if(root&&root.matches(TX)){const ns=tnodes(root),st=[];let a=0;for(const t of ns){st.push(a);a+=t.length}c={ns,st,full:ns.map(t=>t.data).join('')}}
  cache.set(ta,c);return c;
 }
 function charAt(ta,o,cache){
  const c=textOf(ta,cache);if(!c||o>=c.full.length)return null;
  let lo=0,hi=c.ns.length-1;while(lo<hi){const m=(lo+hi+1)>>1;if(c.st[m]<=o)lo=m;else hi=m-1}
  const n=c.ns[lo],k=o-c.st[lo];return k<n.length?[n,k]:null;
 }
 function charRect(ta,o,cache){
  const q=charAt(ta,o,cache);if(!q)return null;const[n,k]=q;
  const r=document.createRange();r.setStart(n,k);r.setEnd(n,k+1);const R=r.getClientRects()[0]||r.getBoundingClientRect();
  return!R.width&&!R.height?'hidden':R;
 }
 function textAnchor(cx,cy){
  let pos=null;cap.style.display='none';
  try{if(document.caretRangeFromPoint){const r=document.caretRangeFromPoint(cx,cy);if(r)pos=[r.startContainer,r.startOffset]}else if(document.caretPositionFromPoint){const q=document.caretPositionFromPoint(cx,cy);if(q)pos=[q.offsetNode,q.offset]}}catch(e){}
  cap.style.display='';
  if(!pos||!pos[0]||pos[0].nodeType!==3)return null;
  const n=pos[0],root=n.parentElement.closest(TX);if(!root||!root.id||n.parentElement.closest(EX))return null;
  const cache=new Map(),c=textOf(root.id,cache);if(!c)return null;
  let o=off(root,c.ns,n,pos[1]);const L=c.full.length;
  let f=o;while(f<L&&/\s/.test(c.full[f]))f++;
  if(f>=L){f=Math.min(o,L)-1;while(f>=0&&/\s/.test(c.full[f]))f--}
  if(f<0)return null;
  const R=charRect(root.id,f,cache);if(!R||R==='hidden'||Math.hypot(R.left+R.width/2-cx,R.top+R.height/2-cy)>320)return null;
  return{ta:root.id,o:f,R};
 }
 function mkPath(h){const g=document.createElementNS(NS,'path');g.setAttribute('class','ik');g.dataset.id=h.id;inkStyle(g,h);g.setAttribute('d',pathD(h.p));return g}
 function inkStyle(g,h){g.setAttribute('stroke',HEX[h.c]);g.setAttribute('stroke-width',h.z)}
 function lay(h,cache=new Map()){
  const g=ink.get(h.id);if(!g)return;
  const hideG=()=>{g.style.display='none';geo.delete(h.id)};
  let ox,oy,sx=1;
  const R=h.ta?charRect(h.ta,h.o,cache):null;
  if(R==='hidden'){lost.delete(h.id);return hideG()}
  if(R){ox=R.left+scrollX;oy=R.top+scrollY}
  else{
   const el=anchorEl(h.a);if(!el){hideG();lost.add(h.id);return}
   const r=el.getBoundingClientRect();if(!r.width&&!r.height){lost.delete(h.id);return hideG()}
   sx=Math.abs(r.width/h.w-1)>.02?r.width/h.w:1;ox=r.left+scrollX+(h.dx||0)*sx;oy=r.top+scrollY+(h.dy||0);
  }
  lost.delete(h.id);const lb=bbox(h.p);
  g.style.display='';g.setAttribute('transform',`translate(${r1(ox)},${r1(oy)})`+(sx!==1?` scale(${sx.toFixed(4)},1)`:''));
  geo.set(h.id,{ox,oy,sx,bb:[ox+lb[0]*sx,oy+lb[1],ox+lb[2]*sx,oy+lb[3]]});
 }
 const layAll=()=>{const cache=new Map();for(const h of H.values())if(h.y==='d')lay(h,cache)};
 new ResizeObserver(()=>requestAnimationFrame(layAll)).observe(document.body);
 document.addEventListener('toggle',layAll,true);

 function render(){
  for(const id of [...els.keys()])if(!H.has(id))unwrap(id);
  for(const id of [...ink.keys()])if(!H.has(id)){ink.get(id).remove();ink.delete(id);geo.delete(id)}
  lost.clear();const cache=new Map();
  [...H.values()].sort((a,b)=>a.ts-b.ts).forEach(h=>{
   if(h.y==='d'){let g=ink.get(h.id);if(!g){g=mkPath(h);ink.set(h.id,g);svg.append(g)}else{inkStyle(g,h);g.setAttribute('d',pathD(h.p))}lay(h,cache)}
   else if(els.has(h.id))paint(h);else if(!wrap(h))lost.add(h.id);
  });
  count();if(!ls.hidden)list();
 }
 const count=()=>{cnt.textContent=H.size;un.disabled=!undo.length};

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
   const id=await us.id();if(!id)return;
   col=db.collection('data/users/'+id);
   say('Connecting to your account…');
   const tm=setTimeout(()=>say('Can’t reach your account yet. Marks are saved in this browser.'),10000);
   col.onSnapshot(snap=>{const live=!snap.metadata.fromCache;if(live){clearTimeout(tm);say('Marks sync to your account.')}merge(snap.docs,live)},
    ()=>{clearTimeout(tm);col=null;say('Sync stopped. Marks are saved in this browser.')});
  }catch(e){col=null}
 })();

 /* adding, removing, undo */
 function add(h){H.set(h.id,h);if(h.y==='d'){const g=mkPath(h);ink.set(h.id,g);svg.append(g);lay(h)}else if(!wrap(h))lost.add(h.id);undo.push({add:[h.id]});if(undo.length>200)undo.shift();push(h.id);count();if(!ls.hidden)list()}
 function drop(ids){
  const out=[];
  for(const id of ids){const h=H.get(id);if(!h)continue;out.push(h);
   if(h.y==='d'){const g=ink.get(id);if(g)g.remove();ink.delete(id);geo.delete(id)}else{if(popId===id)closePop(false);unwrap(id)}
   H.delete(id);lost.delete(id);push(id)}
  if(out.length){count();if(!ls.hidden)list()}
  return out;
 }
 function remove(ids){const out=drop(ids);if(out.length){undo.push({del:out});count()}}
 function undoIt(){const u=undo.pop();if(!u)return;if(u.add)drop(u.add);else{for(const h of u.del){H.set(h.id,h);push(h.id)}render()}count()}
 function set(id,p){const h=H.get(id);if(!h)return;Object.assign(h,p);paint(h);push(id);if(!ls.hidden)list()}

 /* highlighter: select text */
 function fromSel(){
  if(tool!=='hl')return;
  const sel=getSelection();if(!sel.rangeCount||sel.isCollapsed)return;
  const r=sel.getRangeAt(0),el=n=>n.nodeType===1?n:n.parentElement;
  const root=el(r.startContainer).closest(TX)||el(r.endContainer).closest(TX);if(!root)return;
  const ns=tnodes(root),full=ns.map(t=>t.data).join('');
  let s=root.contains(r.startContainer)?off(root,ns,r.startContainer,r.startOffset):0;
  let e=root.contains(r.endContainer)?off(root,ns,r.endContainer,r.endOffset):full.length;
  while(s<e&&/\s/.test(full[s]))s++;while(e>s&&/\s/.test(full[e-1]))e--;
  if(e-s<1)return;
  sel.removeAllRanges();just=Date.now();
  add({id:uid('h'),y:'h',a:root.id,s,e,t:full.slice(s,e).slice(0,3000),c:cur,n:'',ts:Date.now(),sy:false});
 }
 document.addEventListener('touchstart',()=>{touch=true},{passive:true});
 document.addEventListener('mouseup',e=>{if(tool==='hl'&&!(e.target instanceof Element&&e.target.closest('.mk-ui')))setTimeout(fromSel,0)});
 document.addEventListener('keyup',e=>{if(tool==='hl'&&e.key==='Shift')fromSel()});
 document.addEventListener('selectionchange',()=>{if(tool!=='hl'||!touch)return;clearTimeout(selT);selT=setTimeout(fromSel,900)});

 /* marker and eraser: draw on a layer over the page; two fingers scroll on touch screens */
 function startStroke(cx,cy){const g=document.createElementNS(NS,'path');g.setAttribute('class','ik');g.setAttribute('stroke',HEX[cur]);g.setAttribute('stroke-width',SIZE[size]);stroke={g,p:[r1(cx+scrollX),r1(cy+scrollY)]};g.setAttribute('d',pathD(stroke.p));svg.append(g)}
 function addPt(cx,cy){if(!stroke)return;const p=stroke.p,x=r1(cx+scrollX),y=r1(cy+scrollY);if(Math.hypot(x-p[p.length-2],y-p[p.length-1])<1.5)return;p.push(x,y);stroke.g.setAttribute('d',pathD(p));if(p.length>=3990){endStroke();startStroke(cx,cy)}}
 function cancelStroke(){if(stroke){stroke.g.remove();stroke=null}}
 function endStroke(){
  const s=stroke;stroke=null;if(!s)return;s.g.remove();
  const b=bbox(s.p),cx=(b[0]+b[2])/2-scrollX,cy=(b[1]+b[3])/2-scrollY,A=pickAnchor(cx,cy);if(!A)return;
  const r=A.el.getBoundingClientRect(),T=textAnchor(cx,cy),h={id:uid('d'),y:'d',a:A.a,w:r1(r.width)||1,z:SIZE[size],c:cur,ts:Date.now(),sy:false};
  let ox=r.left+scrollX,oy=r.top+scrollY;
  if(T){Object.assign(h,{ta:T.ta,o:T.o,dx:r1(T.R.left-r.left),dy:r1(T.R.top-r.top)});ox=T.R.left+scrollX;oy=T.R.top+scrollY}
  h.p=s.p.map((v,i)=>r1(v-(i%2?oy:ox)));add(h);
 }
 const segD=(px,py,ax,ay,bx,by)=>{const dx=bx-ax,dy=by-ay,L=dx*dx+dy*dy,t=L?clamp(((px-ax)*dx+(py-ay)*dy)/L,0,1):0;return Math.hypot(px-ax-t*dx,py-ay-t*dy)};
 function hit(h,x,y,R){
  const o=geo.get(h.id);if(!o)return false;const b=o.bb;if(x<b[0]-R||x>b[2]+R||y<b[1]-R||y>b[3]+R)return false;
  const p=h.p,X=i=>o.ox+p[i]*o.sx,Y=i=>o.oy+p[i+1];
  if(p.length<4)return Math.hypot(X(0)-x,Y(0)-y)<=R;
  for(let i=0;i<p.length-2;i+=2)if(segD(x,y,X(i),Y(i),X(i+2),Y(i+2))<=R)return true;
  return false;
 }
 function eraseAt(cx,cy){
  const x=cx+scrollX,y=cy+scrollY,gone=[];
  for(const h of H.values())if(h.y==='d'&&hit(h,x,y,8+h.z/2))gone.push(h.id);
  for(const el of document.elementsFromPoint(cx,cy)){const m=el.closest('mark.hl');if(m){gone.push(m.dataset.id);break}}
  if(gone.length){const out=drop(gone);if(erased)erased.push(...out);else if(out.length){undo.push({del:out});count()}}
 }
 const avgY=()=>{let s=0;for(const f of fingers.values())s+=f;return s/fingers.size};
 cap.addEventListener('pointerdown',e=>{
  if(e.pointerType==='mouse'&&e.button!==0)return;
  e.preventDefault();fingers.set(e.pointerId,e.clientY);try{cap.setPointerCapture(e.pointerId)}catch(x){}
  if(fingers.size>1){cancelStroke();two=avgY();return}
  if(two!=null)return;
  if(tool==='pen')startStroke(e.clientX,e.clientY);else{erased=[];eraseAt(e.clientX,e.clientY)}
 });
 cap.addEventListener('pointermove',e=>{
  if(!fingers.has(e.pointerId))return;fingers.set(e.pointerId,e.clientY);
  if(two!=null){if(fingers.size>1){const y=avgY();scrollBy({top:two-y,behavior:'instant'});two=y}return}
  const evs=(e.getCoalescedEvents&&e.getCoalescedEvents())||[];
  for(const v of evs.length?evs:[e]){if(tool==='pen')addPt(v.clientX,v.clientY);else eraseAt(v.clientX,v.clientY)}
 });
 const lift=cancel=>e=>{
  if(!fingers.delete(e.pointerId))return;if(fingers.size)return;
  two=null;if(stroke){if(cancel)cancelStroke();else endStroke()}
  if(erased){if(erased.length)undo.push({del:erased});erased=null;count()}
 };
 cap.addEventListener('pointerup',lift(false));cap.addEventListener('pointercancel',lift(true));
 cap.addEventListener('contextmenu',e=>e.preventDefault());

 /* toolbar */
 const pressBy=(box,k,v)=>$$('button',box).forEach(b=>b.setAttribute('aria-pressed',b.dataset[k]===v));
 const tone=()=>{document.body.style.setProperty('--mk',HEX[cur]);pressBy($('#mk-sw'),'c',cur);pressBy(szr,'z',size)};
 const hintTxt=()=>{hint.textContent=tool==='pen'?(coarse?'Draw with one finger. Scroll with two.':'Draw anywhere on the page. The mouse wheel still scrolls. Ctrl+Z undoes.'):tool==='erase'?(coarse?'Rub over a drawing or highlight to erase it. Scroll with two fingers.':'Drag over a drawing or highlight to erase it.'):coarse?'Press and hold to select text; it’s highlighted a moment after you stop. Tap a highlight to add a note.':'Select text to highlight it. Click a highlight to add a note.'};
 function setTool(t){
  cancelStroke();fingers.clear();two=null;
  tool=t;if(t==='pen'||t==='hl'){last=t;prefs()}
  cap.hidden=!(t==='pen'||t==='erase');cap.dataset.t=t;
  document.body.classList.toggle('mk-on',t==='hl');
  tg.setAttribute('aria-pressed',t!=='off');pan.hidden=t==='off';szr.hidden=t!=='pen';
  pressBy($('#mk-tl'),'t',t);hintTxt();tone();
 }
 tg.onclick=()=>setTool(tool==='off'?last:'off');
 TOOLS.forEach(b=>b.onclick=()=>setTool(b.dataset.t));
 $$('#mk-sw button').forEach(b=>b.onclick=()=>{cur=b.dataset.c;prefs();if(tool==='erase')setTool(last);else tone()});
 $$('#mk-sz button').forEach(b=>b.onclick=()=>{size=b.dataset.z;prefs();tone()});
 un.onclick=undoIt;
 $('#mk-lo').onclick=()=>{ls.hidden=false;list();$('#mk-lx').focus()};
 $('#mk-lx').onclick=()=>{ls.hidden=true;$('#mk-lo').focus()};

 /* clicking a highlight opens its note */
 document.addEventListener('click',e=>{
  const t=e.target;if(!(t instanceof Element))return;
  if(Date.now()-just<450&&t.closest(TX)){e.preventDefault();e.stopPropagation();return}
  const m=t.closest('mark.hl');
  if(!m){if(!pop.hidden&&!t.closest('#mk-pop'))closePop(true);return}
  e.preventDefault();e.stopPropagation();openPop(m.dataset.id);
 },true);
 function anchor(id){const ms=els.get(id);return ms&&ms.length?ms[ms.length-1]:null}
 function openPop(id){
  const h=H.get(id),m=anchor(id);if(!h||!m)return;
  if(popId&&popId!==id)saveNote();
  hide();noteOn=false;popId=id;nt.value=h.n;pressBy($('#mk-pc'),'c',h.c);pop.hidden=false;
  const r=m.getBoundingClientRect(),w=pop.offsetWidth,ph=pop.offsetHeight;
  let x=clamp(r.left+r.width/2-w/2,8,innerWidth-w-8),y=r.bottom+10;if(y+ph>innerHeight-8&&r.top-ph-10>8)y=r.top-ph-10;
  pop.style.left=(x+scrollX)+'px';pop.style.top=(y+scrollY)+'px';
  if(!coarse)nt.focus({preventScroll:true});
 }
 function saveNote(){clearTimeout(ntT);const h=popId&&H.get(popId);if(h&&h.n!==nt.value)set(popId,{n:nt.value.slice(0,4000)})}
 function closePop(save){if(pop.hidden)return;if(save)saveNote();const id=popId;popId=null;pop.hidden=true;return id}
 nt.addEventListener('input',()=>{clearTimeout(ntT);ntT=setTimeout(saveNote,800)});
 $$('#mk-pc button').forEach(b=>b.onclick=()=>{if(!popId)return;set(popId,{c:b.dataset.c});pressBy($('#mk-pc'),'c',b.dataset.c)});
 $('#mk-del').onclick=()=>{if(popId)remove([popId])};
 $('#mk-ok').onclick=()=>closePop(true);
 document.addEventListener('keydown',e=>{
  const inField=e.target instanceof Element&&e.target.closest('input,textarea,select');
  if((e.ctrlKey||e.metaKey)&&!e.shiftKey&&e.key.toLowerCase()==='z'&&tool!=='off'&&!inField){e.preventDefault();undoIt();return}
  if(e.key!=='Escape')return;
  if(!pop.hidden){const id=closePop(true),m=anchor(id);if(m)m.scrollIntoView({block:'nearest'})}
  else if(!ls.hidden){ls.hidden=true;$('#mk-lo').focus()}
  else if(tool!=='off')setTool('off');
 });

 /* hovering a highlight with a note shows the note */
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

 /* My marks: everything in page order, strokes drawn together grouped as one drawing */
 function posTop(el){let r=el.getBoundingClientRect();if(!r.width&&!r.height){const d=el.closest('details');if(d)r=d.getBoundingClientRect()}return r.top+scrollY}
 function headOf(sc){if(!sc)return'Not found on the page';if(sc.matches('header.hero'))return'Intro';if(sc.matches('footer'))return'Footer';const h=sc.querySelector('h3,h2');return h?h.textContent:'Page'}
 function entries(){
  const out=[];
  for(const h of H.values())if(h.y!=='d'){const m=(els.get(h.id)||[])[0];out.push({k:'h',ids:[h.id],h,sc:m?m.closest(SCOPE):null,top:m?posTop(m):Infinity})}
  let g=null;
  for(const h of [...H.values()].filter(h=>h.y==='d').sort((a,b)=>a.ts-b.ts)){
   const sk=h.a.slice(0,h.a.lastIndexOf(':'));
   if(g&&g.sk===sk&&h.ts-g.end<4000){g.ids.push(h.id);g.hs.push(h);g.end=h.ts}
   else{g={k:'d',sk,ids:[h.id],hs:[h],end:h.ts};out.push(g)}
  }
  for(const e of out)if(e.k==='d'){
   const el=anchorEl(e.hs[0].a),bs=e.ids.map(id=>geo.get(id)).filter(Boolean);
   e.el=el;e.sc=el?el.closest(SCOPE):null;e.top=bs.length?Math.min(...bs.map(o=>o.bb[1])):el?posTop(el):Infinity;
  }
  const all=$$(CAND),tl=$$('#tabs a').map(a=>a.dataset.t);
  for(const e of out){
   const el=e.k==='h'?(els.get(e.ids[0])||[])[0]:e.el,t=el&&el.closest('[data-tab]');
   e.tb=e.top===Infinity?99:t?Math.max(0,tl.indexOf(t.dataset.tab)):0;
   if(t&&t.hidden&&e.top!==Infinity){const c=el.closest(CAND);e.top=c?all.indexOf(c):0}
  }
  return out.sort((a,b)=>a.tb-b.tb||a.top-b.top);
 }
 function thumb(hs){
  const s=document.createElementNS(NS,'svg'),ps=[];let B=[Infinity,Infinity,-Infinity,-Infinity];s.setAttribute('aria-hidden','true');
  for(const h of hs){const o=geo.get(h.id)||{ox:0,oy:0,sx:1},p=h.p.map((v,i)=>i%2?r1(v+o.oy):r1(o.ox+v*o.sx)),b=bbox(p);ps.push([p,h]);B=[Math.min(B[0],b[0]),Math.min(B[1],b[1]),Math.max(B[2],b[2]),Math.max(B[3],b[3])]}
  const pad=10;s.setAttribute('viewBox',`${r1(B[0]-pad)} ${r1(B[1]-pad)} ${r1(B[2]-B[0]+2*pad)} ${r1(B[3]-B[1]+2*pad)}`);
  for(const [p,h] of ps){const g=document.createElementNS(NS,'path');g.setAttribute('class','ik');g.setAttribute('d',pathD(p));g.setAttribute('stroke',HEX[h.c]);g.setAttribute('stroke-width',2.5);s.append(g)}
  return s;
 }
 function nearTxt(el,h){
  const q=h&&h.ta&&charAt(h.ta,h.o,new Map()),blk=q&&q[0].parentElement.closest(CAND);
  if(blk){
   const r=document.createRange();r.setStart(blk,0);r.setEnd(q[0],q[1]);
   const t=blk.textContent,o=r.toString().length;let a=Math.max(0,o-28),z=Math.min(t.length,o+28);
   while(a>0&&/\S/.test(t[a-1])&&o-a<40)a--;while(z<t.length&&/\S/.test(t[z])&&z-o<40)z++;
   return'Near \u201c'+(a>0?'\u2026':'')+t.slice(a,z).replace(/\s+/g,' ').trim()+(z<t.length?'\u2026':'')+'\u201d';
  }
  if(!el||!el.matches(CAND))return'';
  if(el.matches('figure')){const l=el.querySelector('[aria-label]');return l?'On the graph: '+l.getAttribute('aria-label').split('.')[0]:'On a graph'}
  const t=(el.innerText||el.textContent).replace(/\s+/g,' ').trim();return t?'Near “'+(t.length>70?t.slice(0,67)+'…':t)+'”':'';
 }
 function item(e){
  const row=document.createElement('div'),go=document.createElement('button'),x=document.createElement('button'),tx=document.createElement('span');
  row.className='mk-it';go.type=x.type='button';go.className='mk-go';x.className='mk-x';x.textContent='×';
  if(e.k==='h'){
   const h=e.h,bar=document.createElement('i'),q=document.createElement('q');bar.dataset.c=h.c;q.textContent=h.t.length>160?h.t.slice(0,157)+'…':h.t;tx.append(q);
   if(h.n.trim()){const n=document.createElement('em');n.textContent=h.n;tx.append(n)}
   go.append(bar,tx);x.setAttribute('aria-label','Delete highlight');
  }else{
   go.classList.add('dr');const b=document.createElement('b'),nr=document.createElement('span');
   b.textContent=e.ids.length>1?`Drawing · ${e.ids.length} strokes`:'Drawing';nr.className='nr';nr.textContent=nearTxt(e.el,e.hs[0]);tx.append(b,nr);
   go.append(thumb(e.hs),tx);x.setAttribute('aria-label','Delete drawing');
  }
  if(e.ids.every(id=>lost.has(id))){const s=document.createElement('small');s.textContent='Not found on the page any more.';tx.append(s);go.disabled=true}
  else go.onclick=()=>e.k==='h'?jumpH(e.ids[0]):jumpD(e);
  x.onclick=()=>remove(e.ids);
  row.append(go,x);return row;
 }
 function list(){
  const es=entries();li.replaceChildren();
  if(!es.length){const p=document.createElement('p');p.className='mk-none';p.textContent='Nothing yet. Pick the marker and draw, or highlight some text.';li.append(p)}
  let prev=null;
  for(const e of es){const hd=headOf(e.top===Infinity?null:e.sc);if(hd!==prev){prev=hd;const g=document.createElement('h5');g.textContent=hd;li.append(g)}li.append(item(e))}
  clr.hidden=!es.length;clr.dataset.arm='';clr.textContent='Delete everything';
 }
 function flash(nodes){$$('.fl').forEach(n=>n.classList.remove('fl'));nodes.forEach(n=>n.classList.add('fl'));clearTimeout(flT);flT=setTimeout(()=>nodes.forEach(n=>n.classList.remove('fl')),1600)}
 function jumpH(id){
  const ms=els.get(id);if(!ms||!ms.length)return;
  tabFor(ms[0]);const d=ms[0].closest('details:not([open])');if(d)d.open=true;
  if(innerWidth<900)ls.hidden=true;
  ms[0].scrollIntoView({block:'center'});flash(ms);
  setTimeout(()=>openPop(id),innerWidth<900?350:0);
 }
 function jumpD(e){
  tabFor(anchorEl(e.hs[0].a));
  for(const h of e.hs){const el=anchorEl(h.a),d=el&&el.closest('details:not([open])');if(d)d.open=true}
  layAll();const bs=e.ids.map(id=>geo.get(id)).filter(Boolean);if(!bs.length)return;
  if(innerWidth<900)ls.hidden=true;
  const top=Math.min(...bs.map(o=>o.bb[1])),bot=Math.max(...bs.map(o=>o.bb[3]));
  scrollTo({top:Math.max(0,(top+bot)/2-innerHeight/2)});flash(e.ids.map(id=>ink.get(id)).filter(Boolean));
 }
 clr.onclick=()=>{
  if(clr.dataset.arm!=='1'){clr.dataset.arm='1';clr.textContent=`Click again to delete all ${H.size}`;clearTimeout(clrT);clrT=setTimeout(()=>{clr.dataset.arm='';clr.textContent='Delete everything'},3500);return}
  clearTimeout(clrT);closePop(false);remove([...H.keys()]);list();
 };

 tone();hintTxt();render();
 window.__MK={H,els,ink,geo,setTool,fromSel,list,undoIt};
}

/* ---------- boot ---------- */
let adSet=()=>{},caLoad=()=>{},fxGo=()=>{};
[()=>sd('sdh'),()=>sd('sd'),ppb,cflow,sorter,slope,mc,bond,mm,()=>{adSet=adas()},ib,lm,dt,bf,cr,sc,()=>{caLoad=ca()},()=>{fxGo=fxw()},bop,ppp,cards,exams,acrF,marker].forEach(f=>{try{f()}catch(e){console.error(e)}});
$$('[data-go-ad]').forEach(b=>b.onclick=()=>{adSet(b.dataset.goAd);$('#ad').scrollIntoView({block:'center'})});
$$('[data-ca]').forEach(b=>b.onclick=()=>{caLoad(b.dataset.ca);$('#ca-o').scrollIntoView({block:'center'})});
$$('[data-fx]').forEach(b=>b.onclick=()=>fxGo(b.dataset.fx));
outs();
}
