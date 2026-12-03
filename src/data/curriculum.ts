import {
  ChecklistItem,
  CurrencyCode,
  CurriculumModule,
  FxRatesState,
  QuizQuestion,
  SchemaProfile,
} from '../types/academy';

export const CURRENCY_META: Record<
  CurrencyCode,
  { symbol: string; minorFactor: number; decimals: number; label: string }
> = {
  USD: { symbol: '$', minorFactor: 100, decimals: 2, label: 'US Dollar' },
  EUR: { symbol: '€', minorFactor: 100, decimals: 2, label: 'Euro' },
  GBP: { symbol: '£', minorFactor: 100, decimals: 2, label: 'British Pound' },
  JPY: { symbol: '¥', minorFactor: 1, decimals: 0, label: 'Japanese Yen' },
  CAD: { symbol: 'C$', minorFactor: 100, decimals: 2, label: 'Canadian Dollar' },
  AUD: { symbol: 'A$', minorFactor: 100, decimals: 2, label: 'Australian Dollar' },
};

export const DEFAULT_FX_RATES: FxRatesState = {
  // Stored scaled by 10,000 (e.g., 10000 = 1.0000 USD, 9200 = 0.9200 EUR per USD)
  ratesPerUsdScaled: {
    USD: 10000,
    EUR: 9200,
    GBP: 7900,
    JPY: 1515000,
    CAD: 13650,
    AUD: 15200,
  },
  updatedAt: '2026-11-25T06:30:00.000Z',
};

export const SCHEMA_PROFILES: SchemaProfile[] = [
  {
    id: 'fx_intraday',
    name: 'FX Intraday Study',
    description: 'Optimized for currency session study with session window, spread, and stop distance tracking.',
    defaultInstrument: 'EUR/USD',
    columns: [
      {
        id: 'session',
        label: 'Session',
        type: 'select',
        options: ['London Open', 'LDN-NY Overlap', 'New York', 'Tokyo'],
      },
      {
        id: 'stop_pips',
        label: 'Stop (Pips)',
        type: 'number',
        placeholder: '20',
      },
      {
        id: 'setup_grade',
        label: 'Plan Adherence',
        type: 'select',
        options: ['A · Followed Rules', 'B · Minor Hesitation', 'C · Rule Break'],
      },
    ],
  },
  {
    id: 'index_demo',
    name: 'Index Futures Demo',
    description: 'Tailored for index study (NAS100 / SPX500) capturing open drive, contract sizing, and volatility regime.',
    defaultInstrument: 'NAS100',
    columns: [
      {
        id: 'market_regime',
        label: 'Volatility Regime',
        type: 'select',
        options: ['NY Open Expansion', 'Midday Range', 'Macro Catalyst'],
      },
      {
        id: 'points_risked',
        label: 'Points Risked',
        type: 'number',
        placeholder: '35',
      },
      {
        id: 'emotional_state',
        label: 'Focus State',
        type: 'select',
        options: ['Calm & Objective', 'Rushed Entry', 'FOMO / Chased'],
      },
    ],
  },
  {
    id: 'swing_multi',
    name: 'Multi-Asset Swing Ledger',
    description: 'Structured for multi-day higher-timeframe observations across FX, commodities, and equities.',
    defaultInstrument: 'XAU/USD',
    columns: [
      {
        id: 'htf_bias',
        label: 'Daily Bias',
        type: 'select',
        options: ['Bullish Structure', 'Bearish Structure', 'Range Equilibrium'],
      },
      {
        id: 'hold_days',
        label: 'Hold Duration (Days)',
        type: 'number',
        placeholder: '3',
      },
      {
        id: 'catalyst',
        label: 'Key Catalyst',
        type: 'text',
        placeholder: 'e.g., CPI / Weekly Level',
      },
    ],
  },
];

export const CURRICULUM_MODULES: CurriculumModule[] = [
  {
    id: 'beg-01',
    number: '01',
    tier: 'beginner',
    title: 'Market Fundamentals & Order Types',
    duration: '12 min study',
    access: 'unlocked',
    summary:
      'Understand how price moves between buyers and sellers, how bid/ask spreads affect your entry cost, and when to deploy Market, Limit, and Stop orders.',
    outcomes: [
      'Distinguish Bid price, Ask price, and spread cost',
      'Choose correctly between Market, Limit, and Stop orders',
      'Avoid slippage traps during illiquid market hours',
    ],
    diagramKey: 'order-types',
    fullLesson: {
      sections: [
        {
          heading: '1. Liquidity & The Bid-Ask Spread',
          body: 'Every tradable market quotes two prices simultaneously: the Bid (the highest price buyers are willing to pay right now) and the Ask (the lowest price sellers are willing to accept). The difference between them is the spread—your immediate transaction cost upon entering a position.',
          keyPoint: 'Liquid major pairs and index futures maintain tight spreads; thin overnight sessions widen spreads and increase execution cost.',
        },
        {
          heading: '2. Market Orders vs. Limit Orders',
          body: 'A Market Order prioritizes speed: it fills immediately at the best available price on the order book. A Limit Order prioritizes price precision: you specify the maximum price you will pay (Buy Limit) or minimum price you will accept (Sell Limit), and the order only executes if price reaches your level.',
        },
        {
          heading: '3. Stop Orders & Protective Stops',
          body: 'A Stop-Loss order sits on the opposite side of your trade to cap downside automatically. When price touches your stop trigger, it converts into an order to exit the trade—protecting your capital even when you step away from the screen.',
          keyPoint: 'Never enter a study simulation or live trade without pre-defining the exact price where your trade thesis is invalidated.',
        },
      ],
      takeaways: [
        'Spread = Ask minus Bid; always factor it into your stop distance.',
        'Use Limit orders at planned levels to control entry price; use Market orders only when immediate execution is required.',
        'A protective Stop-Loss turns an open-ended risk into a fixed, calculable dollar amount.',
      ],
      actionPrompt: 'Use the Order Execution Explorer above to compare how Market, Limit, and Stop orders behave relative to current Bid/Ask price.',
    },
  },
  {
    id: 'beg-02',
    number: '02',
    tier: 'beginner',
    title: 'Currency Pairs, Sessions & Volatility',
    duration: '15 min study',
    access: 'unlocked',
    summary:
      'Learn how base and quote currencies work, how pips measure movement, and why the London–New York session overlap drives the cleanest daily volume.',
    outcomes: [
      'Read Base/Quote currency pairs (e.g., EUR/USD) accurately',
      'Identify the 4 global trading sessions and their overlap windows',
      'Recognize high-spread rollover hours to avoid',
    ],
    diagramKey: 'sessions-overlap',
    fullLesson: {
      sections: [
        {
          heading: '1. Base vs. Quote Currency Mechanics',
          body: 'Currency pairs always compare two economies. In EUR/USD = 1.0850, EUR is the Base currency (1 unit) and USD is the Quote currency. Buying EUR/USD means buying Euros while simultaneously selling US Dollars. For most pairs, 1 pip equals the fourth decimal place (0.0001); for JPY pairs like USD/JPY, 1 pip equals the second decimal place (0.01).',
        },
        {
          heading: '2. The 24-Hour Global Session Cycle',
          body: 'Spot FX trades continuously from Sunday 22:00 UTC to Friday 22:00 UTC across four major regional hubs: Sydney, Tokyo, London, and New York. Volatility is never constant—most meaningful directional moves occur when major institutional desks are open.',
          keyPoint: 'The London–New York overlap (13:00–17:00 UTC) concentrates the highest daily volume and tightest spreads.',
        },
        {
          heading: '3. Avoiding Dead Zones & Rollover Widening',
          body: 'Between 21:00 and 23:00 UTC (New York close into Sydney open), liquidity drops sharply while brokers reset daily swap rates. Beginners often get stopped out artificially during this window simply because spreads widen temporarily.',
        },
      ],
      takeaways: [
        'Base currency = first symbol; Quote currency = second symbol.',
        'Focus study observation on active London or New York hours rather than late-day rollover.',
        'Higher liquidity reduces spread cost and produces cleaner price action.',
      ],
      actionPrompt: 'Scrub the 24-hour UTC Session Timeline above to inspect active institutional windows and liquidity overlaps.',
    },
  },
  {
    id: 'beg-03',
    number: '03',
    tier: 'beginner',
    title: 'Basic Candlestick Anatomy',
    duration: '14 min study',
    access: 'unlocked',
    summary:
      'Decode Open, High, Low, and Close data inside every candle to read buyer vs. seller pressure without relying on cluttered indicators.',
    outcomes: [
      'Read OHLC values on any timeframe candlestick',
      'Interpret body size vs. upper and lower wick rejection',
      'Distinguish momentum candles, pin bars, and indecision dojis',
    ],
    diagramKey: 'candlestick-lab',
    fullLesson: {
      sections: [
        {
          heading: '1. Four Data Points in One Visual Unit',
          body: 'Every candlestick compresses the price battle of a chosen timeframe (e.g., 15 minutes, 1 hour, 1 day) into four numbers: Open, High, Low, and Close. When Close > Open, the candle is bullish (buyers won the period). When Close < Open, the candle is bearish (sellers won the period).',
        },
        {
          heading: '2. Body Dominance vs. Wick Rejection',
          body: 'A large real body with tiny wicks signals decisive one-sided control. Conversely, a long lower wick shows sellers pushed price down during the period, only for buyers to step in aggressively and drive the close back up before the timer expired.',
          keyPoint: 'A single candlestick pattern means very little in isolation—location at a key level and higher-timeframe context give a wick its meaning.',
        },
        {
          heading: '3. Three Core Archetypes for Beginners',
          body: 'Focus on three readable structures before memorizing dozens of names: (1) Momentum/Marubozu candles (strong body, minimal wicks), (2) Rejection Pin Bars (small body, wick 2x+ body length), and (3) Indecision Dojis (open and close nearly equal, signaling pause or equilibrium).',
        },
      ],
      takeaways: [
        'Body = net distance between Open and Close; Wicks = intrabar extremes rejected before close.',
        'Long wicks reflect rejected price exploration, not guaranteed reversals.',
        'Always wait for the candle to close before treating a pattern as confirmed.',
      ],
      actionPrompt: 'Adjust the OHLC sliders in the Interactive Candlestick Lab above to build a Rejection Pin Bar, Doji, and Momentum candle.',
    },
  },
  {
    id: 'beg-04',
    number: '04',
    tier: 'beginner',
    title: 'Risk Management Basics (The 1% Rule)',
    duration: '16 min study',
    access: 'unlocked',
    summary:
      'Build the single habit that separates surviving traders from blown accounts: fixed fractional risk sizing, drawdown math, and stop-loss discipline.',
    outcomes: [
      'Apply the 1% maximum risk-per-trade rule across any account size',
      'Understand asymmetric drawdown recovery math',
      'Compute position size from stop distance instead of guessing lot size',
    ],
    diagramKey: 'drawdown-math',
    fullLesson: {
      sections: [
        {
          heading: '1. Why Capital Preservation Precedes Strategy',
          body: 'Even a strategy with a 55% win rate routinely experiences 6 to 8 consecutive losses over a large sample of trades. If you risk 10% per trade, six losses wipes out nearly half your account. If you risk 1% per trade, six losses leaves 94.1% of your capital intact—keeping your psychology calm and your edge intact.',
        },
        {
          heading: '2. The Asymmetry of Losses',
          body: 'Losses compound faster than gains because your recovery base shrinks. Losing 10% requires an 11.1% gain just to break even. Losing 50% requires a 100% gain to return to your starting balance. Keeping single-trade risk at 0.5%–1.0% prevents deep drawdowns before they begin.',
          keyPoint: 'Position size is always a math output—never pick an arbitrary lot size before measuring your stop-loss distance.',
        },
        {
          heading: '3. The Position Sizing Formula',
          body: 'Always calculate position size in three steps: (1) Multiply Account Balance by Risk % (e.g., $10,000 × 1% = $100 max risk). (2) Measure Stop-Loss distance in pips or points. (3) Divide Max Risk ($) by (Stop Distance × Value per pip/point).',
        },
      ],
      takeaways: [
        'Cap risk at 0.5% to 1.0% per setup during your learning phase.',
        'Risk amount stays constant in dollars; lot size shrinks when stop distance widens.',
        'Never move a stop-loss further away to "give a losing trade more room."',
      ],
      actionPrompt: 'Test the Drawdown Recovery Curve above, then open the Position Size Calculator in Tools & Matrix to size a real setup.',
    },
  },
  {
    id: 'beg-05',
    number: '05',
    tier: 'beginner',
    title: 'Pre-Trade Routine & Expectancy Simulation',
    duration: '15 min study',
    access: 'unlocked',
    summary:
      'Think in 30-trade probabilities rather than single outcomes. Learn how win rate and average R-multiple combine into positive expectancy.',
    outcomes: [
      'Compute strategy expectancy in R-multiples across a sample',
      'Understand why a 40% win rate at 1:2.5 R:R is strongly profitable',
      'Follow a 5-point pre-trade checklist before logging any demo position',
    ],
    diagramKey: 'expectancy-lab',
    fullLesson: {
      sections: [
        {
          heading: '1. Thinking in Samples, Not Single Trades',
          body: 'Any individual trade outcome is near-random noise. Edge only expresses itself across 30 to 100 disciplined executions following identical rules. Expectancy measures your average R gained or lost per trade over time: Expectancy = (Win% × Avg Win R) - (Loss% × Avg Loss R).',
          keyPoint: 'You do not need an 80% win rate to succeed—controlling average loss to 1.0R while capturing 2.0R–3.0R winners creates strong positive expectancy even at a 40% win rate.',
        },
        {
          heading: '2. The 5-Point Pre-Trade Checklist',
          body: 'Before entering any study trade in your demo account or Hiverland Tracking Matrix, verify five checks: (1) Active liquid session, (2) Clear structural invalidation point, (3) Risk <= 1.0% of account equity, (4) At least 1:2 potential to the next opposing barrier, and (5) No major scheduled macro shock in the next 15 minutes.',
        },
        {
          heading: '3. Logging Process Separately From Outcome',
          body: 'Record every practice trade in the Multi-Currency Tracking Matrix immediately after exit. Tag whether you followed your plan (Grade A) regardless of whether the trade won or lost.',
        },
      ],
      takeaways: [
        'Expectancy links Win Rate and Risk-to-Reward into one objective number.',
        'A high-R system requires patience during normal 4–6 trade losing clusters.',
        'Log every setup in the Hiverland Tracking Matrix to replace memory with real data.',
      ],
      actionPrompt: 'Experiment with Win Rate and Average Win R sliders in the Expectancy Simulator above, then log a sample entry in Tools & Matrix.',
    },
  },
  {
    id: 'int-01',
    number: '06',
    tier: 'intermediate',
    title: 'Market Structure & Swing Mapping',
    duration: '22 min study',
    access: 'unlocked',
    summary:
      'Learn objective rules for identifying Higher Highs, Higher Lows, Break of Structure (BOS), and Change of Character (CHoCH) without hindsight bias.',
    outcomes: [
      'Map swing highs and swing lows mechanically across timeframes',
      'Separate valid structural breaks from temporary liquidity wicks',
      'Align directional bias with the dominant structural leg',
    ],
    fullLesson: {
      sections: [
        {
          heading: '1. Internal vs. Swing Structure',
          body: 'Most traders misread trend reversals because they confuse an internal pullback inside a 4H range with a genuine structural shift. Mechanical swing mapping defines a valid swing point strictly by confirmed candle closes beyond the prior opposing extreme.',
          keyPoint: 'A wick spike beyond a swing high or low without a candle body close often signals a liquidity sweep rather than a true Break of Structure.',
        },
        {
          heading: '2. Break of Structure (BOS) vs. Change of Character (CHoCH)',
          body: 'In an uptrend (Higher Highs and Higher Lows), every confirmed close above the prior swing high is a Break of Structure confirming continuation. When price fails to make a new high and closes below the most recent protected Higher Low, that signals a Change of Character (CHoCH)—warning that order flow may be shifting.',
        },
        {
          heading: '3. Trading With the Protected Leg',
          body: 'Keep directional bias aligned with the last confirmed impulse leg until the opposing structural boundary breaks cleanly.',
        },
      ],
      takeaways: [
        'Require a confirmed candle close to validate a Break of Structure.',
        'Separate higher-timeframe swing structure from lower-timeframe internal pullbacks.',
        'Wait for a protected swing point to hold before defining trend continuation.',
      ],
      actionPrompt: 'Practice marking 4H and 1H swing highs/lows on your chart and log your structure notes in the Study Workspace.',
    },
  },
  {
    id: 'int-02',
    number: '07',
    tier: 'intermediate',
    title: 'Key Levels, Supply/Demand & Liquidity Zones',
    duration: '25 min study',
    access: 'unlocked',
    summary:
      'Identify where resting orders cluster—prior session highs/lows, untested zones, and equal highs/lows—to avoid becoming exit liquidity.',
    outcomes: [
      'Distinguish high-probability fresh zones from mitigated levels',
      'Spot stop-runs around obvious double tops and equal lows',
      'Build clean daily pre-market level maps in under 10 minutes',
    ],
    fullLesson: {
      sections: [
        {
          heading: '1. Why Obvious Support Breaks First',
          body: 'Clean horizontal levels attract clustered stop-losses just beyond the wick. Before an authentic move begins, price frequently sweeps those resting stops to fill larger counter-orders—a phenomenon known as a liquidity sweep.',
          keyPoint: 'Treat equal highs, equal lows, and prior session extremes as liquidity pools rather than rigid walls.',
        },
        {
          heading: '2. Scoring Zone Quality',
          body: 'Strong supply and demand zones exhibit three traits: (1) Freshness—price has not returned to mitigate the origin yet, (2) Sharp departure with imbalance, and (3) A clear Break of Structure leaving the zone behind.',
        },
        {
          heading: '3. Pre-Market Top-Down Level Mapping',
          body: 'Before each session, mark only three essentials: Previous Day High/Low, the current Asian session range, and the nearest unmitigated 4H/1H origin zone.',
        },
      ],
      takeaways: [
        'Once a zone is tested repeatedly, most resting orders have already been filled.',
        'Wait for price to sweep obvious equal highs/lows and reclaim structure before entering.',
        'Keep charts uncluttered with 3–4 objective daily reference levels.',
      ],
      actionPrompt: 'Map Previous Day High/Low and share an annotated setup card in the Chart & Idea Lab room.',
    },
  },
  {
    id: 'int-03',
    number: '08',
    tier: 'intermediate',
    title: 'Structured Trade Journaling & Review Habits',
    duration: '18 min study',
    access: 'unlocked',
    summary:
      'Turn random trade screenshots into actionable statistical feedback by tracking setup grade, rule adherence, MAE/MFE, and emotional state.',
    outcomes: [
      'Log execution quality separately from P&L outcomes',
      'Measure Maximum Adverse Excursion (MAE) to tighten stops objectively',
      'Run a repeatable 20-minute Sunday review protocol',
    ],
    fullLesson: {
      sections: [
        {
          heading: '1. Outcome Bias vs. Process Score',
          body: 'A winning trade taken outside your plan reinforces bad habits; a losing trade executed according to strict rules is a statistical success. Separating Process Score (Grade A/B/C) from financial P&L is the turning point in consistent development.',
          keyPoint: 'Judge every trade by whether you followed your pre-defined checklist—never by luck on a single outcome.',
        },
        {
          heading: '2. Measuring MAE and MFE',
          body: 'Track Maximum Adverse Excursion (how far price moved against you before hitting target) and Maximum Favorable Excursion (how far price ran in your favor). Over 20–30 logs, MAE reveals if your stops are routinely too tight or overly wide.',
        },
        {
          heading: '3. The 20-Minute Weekly Review',
          body: 'Every weekend, group your Multi-Currency Matrix logs by Grade A vs. Grade C setups. Eliminating Grade C impulse trades often improves net R-multiple faster than searching for a new strategy.',
        },
      ],
      takeaways: [
        'Always assign a Plan Adherence grade immediately after closing a position.',
        'Audit trades in batches of 20 rather than reacting to one red day.',
        'Use custom columns in the Hiverland Tracking Matrix to spot emotional triggers.',
      ],
      actionPrompt: 'Open Matrix & Calc and add a custom Focus State column to track your rule adherence.',
    },
  },
  {
    id: 'pro-01',
    number: '09',
    tier: 'pro',
    title: 'Advanced Execution Frameworks & Confirmation Models',
    duration: '35 min study',
    access: 'unlocked',
    summary:
      'Complete rule-based entry models combining higher-timeframe Point of Interest (POI) reaction with lower-timeframe structural confirmation.',
    outcomes: [
      'Execute 3-step confirmation entries rather than blind limit guessing',
      'Filter low-probability mid-range setups automatically',
      'Define exact invalidation and partial-exit criteria before entry',
    ],
    fullLesson: {
      sections: [
        {
          heading: '1. The 3-Step Confirmation Sequence',
          body: 'Instead of placing blind limit orders at every higher-timeframe zone, wait for three objective events: (1) Price taps a higher-timeframe Point of Interest, (2) A lower-timeframe liquidity sweep occurs, and (3) A clear lower-timeframe Change of Character closes in your trade direction.',
          keyPoint: 'Patience at the Point of Interest eliminates catching falling knives during strong opposing momentum.',
        },
        {
          heading: '2. Filtering Mid-Range Noise',
          body: 'Never execute inside the middle 40% of a higher-timeframe dealing range where reward-to-risk is compressed. Restrict entries to discounted lows in an uptrend or premium highs in a downtrend.',
        },
        {
          heading: '3. Exact Invalidation Placement',
          body: 'Place protective stops cleanly beyond the structural swing extreme created during the confirmation sequence—never inside arbitrary round-number offsets.',
        },
      ],
      takeaways: [
        'Combine Location (HTF POI) + Trigger (LTF CHoCH) + Timing (Active Session).',
        'Skip setups in the dead center of a range.',
        'Pre-define invalidation and target zones before clicking buy or sell.',
      ],
      actionPrompt: 'Size your next confirmation setup with the Position Size Calculator before entering.',
    },
  },
  {
    id: 'pro-02',
    number: '10',
    tier: 'pro',
    title: 'Asymmetric Risk-to-Reward Discipline',
    duration: '28 min study',
    access: 'unlocked',
    summary:
      'Engineer positive expectancy through dynamic trade management, breakeven timing rules, trailing structure stops, and drawdown scaling.',
    outcomes: [
      'Scale partial exits without sacrificing 3R+ runner potential',
      'Avoid premature breakeven moves that choke valid retracements',
      'Apply tiered drawdown risk scaling (1.0% -> 0.5% -> Review)',
    ],
    fullLesson: {
      sections: [
        {
          heading: '1. When to Move to Breakeven',
          body: 'Moving a stop-loss to entry after only +0.5R often gets wicked out during normal retracements right before price hits your 3R target. Only move to breakeven once price breaks an opposing structural point in your favor.',
          keyPoint: 'Give valid setups room to breathe until structure confirms your thesis is protected.',
        },
        {
          heading: '2. Partial Profit & Runner Balance',
          body: 'Taking 25%–50% off at +2.0R locks in emotional calm and covers risk, while leaving the remainder to trail behind fresh swing lows/highs toward major opposing liquidity.',
        },
        {
          heading: '3. Tiered Drawdown Protection',
          body: 'If your account drops 4% from peak equity, cut standard trade risk in half (from 1.0% to 0.5%) until you recover 2%. This prevents emotional tilt from compounding drawdowns.',
        },
      ],
      takeaways: [
        'Base breakeven shifts on structure breaks, not arbitrary pip counts.',
        'Use partial exits strategically without over-trimming winners early.',
        'Halve position risk automatically during drawdown streaks.',
      ],
      actionPrompt: 'Check the R:R target breakdown in the Position Size Calculator to plan partial and final targets.',
    },
  },
  {
    id: 'pro-03',
    number: '11',
    tier: 'pro',
    title: 'Multi-Timeframe Top-Down Review Routines',
    duration: '30 min study',
    access: 'unlocked',
    summary:
      'Synchronize Weekly, Daily, 4H, 1H, and 15M charts into a single cohesive narrative so you never trade against higher-timeframe order flow.',
    outcomes: [
      'Build a repeatable 15-minute morning prep routine',
      'Resolve conflicting signals between 4H bullish and 15M bearish trends',
      'Identify high-conviction expansion days vs. inside consolidation days',
    ],
    fullLesson: {
      sections: [
        {
          heading: '1. Top-Down Hierarchy (D1 -> 4H -> 1H -> 15M)',
          body: 'Daily and 4H timeframes set the narrative and destination (where liquidity rests). 1H and 15M timeframes simply provide timing and tighter invalidation points along that higher-timeframe path.',
          keyPoint: 'Never marry a 5-minute signal that collides directly into an opposing Daily/4H barrier.',
        },
        {
          heading: '2. Resolving Timeframe Conflicts',
          body: 'When 4H is bullish and 15M is bearish, the 15M downtrend is typically just a pullback toward a 4H demand zone. Wait for the 15M trend to flip bullish inside that 4H zone so both timeframes agree.',
        },
        {
          heading: '3. Economic Calendar Risk Filter',
          body: 'Check high-impact releases (CPI, FOMC, NFP, Central Bank rates) every morning so unexpected spread spikes never catch an active entry off guard.',
        },
      ],
      takeaways: [
        'Higher timeframes define direction; lower timeframes define execution.',
        'Wait for lower-timeframe alignment inside higher-timeframe zones.',
        'Respect scheduled macro volatility windows.',
      ],
      actionPrompt: 'Join a live room or meeting window to compare your top-down bias with peers.',
    },
  },
  {
    id: 'pro-04',
    number: '12',
    tier: 'pro',
    title: 'Annotated Execution Case Studies',
    duration: '45 min study',
    access: 'unlocked',
    summary:
      'Deep-dive trade breakdowns across winning, breakeven, and disciplined losing trades—showing full thought process from thesis to post-trade review.',
    outcomes: [
      'Observe real-time patience during flat or messy price action',
      'See how disciplined losses protect weekly net R-multiple',
      'Audit complete end-to-end case study workflows across FX and Index markets',
    ],
    fullLesson: {
      sections: [
        {
          heading: '1. Case Study A: Disciplined +3.2R London Overlap Trend Continuation',
          body: 'In this walkthrough, Daily structure is bullish after sweeping the prior week low. During the London open, price pulls back cleanly into an unmitigated 1H demand zone, prints a 15M CHoCH, and hits +3.2R ahead of NY midday consolidation with 1.0% fixed risk.',
        },
        {
          heading: '2. Case Study B: The Clean -1.0R Stop-Out',
          body: 'Every system takes losses. Here, all checklist rules were satisfied at the NY open, risk was strictly capped at 1.0%, and when macro news shifted momentum, the hard stop closed the position cleanly for -1.0R—preserving capital for the next A+ setup.',
          keyPoint: 'A well-managed -1.0R loss is a professional execution, not a failure.',
        },
        {
          heading: '3. Case Study C: The No-Trade Chop Day',
          body: 'Recognizing low-volume pre-FOMC consolidation and choosing to stay flat preserves both mental clarity and weekly R-multiple.',
        },
      ],
      takeaways: [
        'Consistent performance comes from repeating small, controlled processes.',
        'Knowing when NOT to trade is an edge in itself.',
        'Share your own trade breakdowns in Hiverland Chats & Calls for peer feedback.',
      ],
      actionPrompt: 'Record your best case study reflection in My Notes and discuss it in Global Lounge.',
    },
  },
];

export const BEGINNER_QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 'q1',
    topic: 'Order Types & Spread',
    question:
      'You want to enter a buy trade ONLY if price pulls back to a lower support level (1.0820) below the current market price (1.0850). Which order type should you place?',
    options: [
      'Buy Market Order',
      'Buy Limit Order',
      'Buy Stop Order',
      'Trailing Stop Order',
    ],
    correctIndex: 1,
    explanation:
      'A Buy Limit order is placed below the current market price and fills only if price drops to your specified level or better, giving you price precision without chasing.',
  },
  {
    id: 'q2',
    topic: 'Sessions & Volatility',
    question:
      'Which daily window typically delivers the highest trading volume and tightest spreads for major currency pairs like EUR/USD and GBP/USD?',
    options: [
      'Late New York rollover (21:00–23:00 UTC)',
      'Early Sydney open (22:00–00:00 UTC)',
      'London–New York session overlap (13:00–17:00 UTC)',
      'Mid-afternoon Tokyo lunch lull (03:00–05:00 UTC)',
    ],
    correctIndex: 2,
    explanation:
      'During the London–New York overlap (13:00–17:00 UTC), both European and North American institutional desks are active simultaneously, creating peak liquidity and minimal spread cost.',
  },
  {
    id: 'q3',
    topic: 'Candlestick Anatomy',
    question:
      'A 1-hour candle opens at 1.0900, drops to a low of 1.0860 during the hour, and recovers to close at 1.0905 (high 1.0908). What does the long lower wick indicate?',
    options: [
      'Strong unchecked selling pressure into the close',
      'Sellers pushed price down, but buyers aggressively rejected the lows before the candle closed',
      'The market was closed during the middle of the hour',
      'A guaranteed 100% reversal for the next week',
    ],
    correctIndex: 1,
    explanation:
      'A long lower wick shows sellers drove price downward intrabar, but buyers absorbed that selling and pushed the close back near the top—demonstrating lower-price rejection.',
  },
  {
    id: 'q4',
    topic: 'Risk Management (1% Rule)',
    question:
      'If your trading account suffers a 50% drawdown (from $10,000 down to $5,000), what percentage gain is mathematically required just to return to $10,000?',
    options: ['50%', '75%', '100%', '150%'],
    correctIndex: 2,
    explanation:
      'Recovering from $5,000 back to $10,000 requires earning $5,000 on a $5,000 base—a 100% gain. This asymmetry is why strict 0.5%–1.0% per-trade risk limits are essential.',
  },
  {
    id: 'q5',
    topic: 'Position Sizing Math',
    question:
      'With a $5,000 account and a strict 1% risk limit ($50 max risk), you set a 25-pip stop-loss on EUR/USD ($10 per pip per 1.00 standard lot). What is the proper position size?',
    options: [
      '0.20 standard lots (2 mini lots)',
      '0.50 standard lots (5 mini lots)',
      '1.00 standard lot',
      '2.00 standard lots',
    ],
    correctIndex: 0,
    explanation:
      'Position Size = $50 max risk / (25 pips × $10/pip) = $50 / $250 = 0.20 standard lots. At 0.20 lots, each pip is worth $2.00, so 25 pips = exactly $50 risk.',
  },
  {
    id: 'q6',
    topic: 'Expectancy & R-Multiples',
    question:
      'A system wins 40% of its trades with an average winner of +2.5R and average loser of -1.0R. What is its mathematical expectancy per trade?',
    options: [
      '-0.20R (losing system)',
      '0.00R (breakeven)',
      '+0.40R per trade',
      '+1.50R per trade',
    ],
    correctIndex: 2,
    explanation:
      'Expectancy = (0.40 × 2.5R) - (0.60 × 1.0R) = 1.00R - 0.60R = +0.40R per trade. Over 50 disciplined trades, that equals +20R net.',
  },
];

export const DEFAULT_CHECKLIST: ChecklistItem[] = [
  {
    id: 'chk-1',
    text: 'Complete the 5 Foundation modules in the Hiverland Learning Hub',
    completed: false,
  },
  {
    id: 'chk-2',
    text: 'Score at least 5 / 6 on the Beginner Knowledge Check',
    completed: false,
  },
  {
    id: 'chk-3',
    text: 'Run 5 practice setups in the Position Size Calculator at <= 1.0% risk',
    completed: false,
  },
  {
    id: 'chk-4',
    text: 'Log at least 3 simulated observations in the Multi-Currency Tracking Matrix',
    completed: false,
  },
  {
    id: 'chk-5',
    text: 'Write down your personal Maximum Daily Loss limit in Session Notes',
    completed: false,
  },
];
