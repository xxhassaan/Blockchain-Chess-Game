const pairs=`
基础	Basic
改良	Improved
高效	Advanced
棋艺教练	Coach
悔棋沙漏	Rewind
战场视野	Vision
棋社金库	Treasury
棋艺学院	Academy
棋子套装	Piece set
棋盘	Board
王冠徽章	Crown badge
启明教练	Dawn Coach
名师教练	Master Coach
宗师教练	Grandmaster Coach
流沙悔棋钟	Sand Rewind Clock
星砂悔棋钟	Stardust Rewind Clock
时光悔棋钟	Timeless Rewind Clock
鹰眼视野	Hawk-eye Vision
慧眼视野	Keen-eye Vision
天眼视野	Sky-eye Vision
铜匣金库	Bronze Treasury
银匣金库	Silver Treasury
金匣金库	Gold Treasury
见习学院	Novice Academy
名门学院	Noble Academy
皇家学院	Royal Academy
翡翠棋子	Jade Pieces
黑曜棋子	Obsidian Pieces
鎏金棋子	Gilded Pieces
胡桃木棋盘	Walnut Board
大理石棋盘	Marble Board
星辉棋盘	Starlight Board
王者之冠	Crown of Kings
累计将军 6 次	Give check 6 times in total
将军次数跨越多轮累计	Checks add up across rounds
吃子数量跨越多轮累计	Captures add up across rounds
对弈与挑战的胜局累计	Wins from sparring and challenges
标出己方受攻击的棋子、对手攻击范围与可吃掉的目标	Marks your attacked pieces, the opponent's attack range and capturable targets
标出己方受攻击的棋子与对手攻击范围	Marks your attacked pieces and the opponent's attack range
标出己方受攻击且缺少保护的棋子	Marks your attacked pieces that lack protection
专属棋子外观，不影响胜负	A unique piece style. It does not affect results.
专属棋盘外观，不影响胜负	A unique board style. It does not affect results.
每局额外 1 次提示与 1 次悔棋，并佩戴金色王冠	One extra hint and one extra undo per game, and a golden crown
战术训练	Tactics training
每级每局多 1 次教练提示，最多 3 级。	Each rank grants 1 extra coach hint per game, up to 3 ranks.
残局研究	Endgame study
1 级与 3 级各让每局多 1 次悔棋。	Ranks 1 and 3 each grant 1 extra undo per game.
棋社经营	Club management
每级让对弈棋币与经验增加 5%，最多 15%。	Each rank adds 5% to sparring coins and XP, up to 15%.
首战告捷	First Victory
赢下 1 局对弈	Win 1 game
常胜棋手	Regular Winner
棋坛名将	Chess Champion
猎手之眼	Hunter's Eye
沙场老将	Battle Veteran
步步紧逼	Relentless
稳固王城	Fortified Kingdom
小兵立功	Humble Hero
将死对手，赢下本局	Checkmate the opponent and win the game
兵卒初阵	Pawn Vanguard
骑士远征	Knight's Expedition
主教协奏	Bishop's Concerto
城堡围攻	Castle Siege
王者棋局	Royal Gambit
起步	Starter
熟练	Skilled
协作	Tactical
综合	All-round
棋坛高手	Chess Master
对手是见习棋手，落子随意。先出中兵和马，抓住对手送上门的棋子，再用后和车合围将死。	The opponent is a novice who plays casually. Develop a center pawn and knight, take any pieces offered, then close in with queen and rook.
尽早出动马和象并完成王车易位；对手只看一步，留意双击和闪击。	Develop knights and bishops early and castle. The opponent sees one move ahead, so look for forks and discovered attacks.
对手会看到简单的吃子陷阱。悔棋沙漏可以撤回失误，教练提示用在关键的局面。	The opponent spots simple capture traps. The rewind hourglass takes back mistakes; save coach hints for critical positions.
对手能算三步。战场视野会标出被攻击的棋子，先保护再进攻，用车占据开放线。	The opponent calculates three moves ahead. Vision marks attacked pieces: protect first, then attack, and put rooks on open files.
大师对手会算四步并看清兑子。保留教练提示给中局，装备 NFT 可以多几次提示与悔棋。	The master calculates four moves ahead and sees every trade. Keep coach hints for the middlegame; NFTs add extra hints and undos.
今天五个阶段已全部领奖。北京时间明天 00:00 重置阶段进度，新的奖励仍需新一轮。	All five stages are claimed today. Stages reset at 00:00 Beijing time tomorrow, and each new reward needs a new round.
上次挑战超时未完成，可以保留装备重新挑战，重置倒计时与本次对局。	The last challenge timed out. Retry with your gear kept; the countdown and the game restart.
上次对局没有达成全部目标，可以保留装备重新挑战，重置倒计时与本次对局。	The last game did not meet every goal. Retry with your gear kept; the countdown and the game restart.
本轮挑战正在计时。也可选择重新开始：装备保留，倒计时与对局归零。	The challenge is running. You can also restart: gear is kept, while the countdown and game reset.
本轮已在时限内达标，请返回挑战面板领取奖励，无需再次开始。	This round met the goals in time. Return to the challenge panel to claim; no need to start again.
装备还没有准备好，请按下方清单补齐。	Your gear is not ready. Complete the checklist below.
重新开始挑战	Restart challenge
确认开始计时	Confirm and start the clock
已达标，返回领取奖励	Goals met. Return to claim
今日五阶段已完成	All five stages done today
今日时间不足	Not enough time today
需先开启新一轮	Start a new round first
需先完成装备准备	Prepare your gear first
经典木质	Classic wood
翡翠	Jade
黑曜	Obsidian
鎏金	Gilded
胡桃木	Walnut
大理石	Marble
星辉	Starlight
兵	Pawn
马	Knight
象	Bishop
车	Rook
后	Queen
王	King
对手	Opponent
这步棋无法执行，请重新选择。	That move cannot be played. Choose again.
挑战达成！回到挑战面板领取奖励。	Challenge complete! Return to the challenge panel to claim.
挑战	Challenge
对弈	Sparring
装备	Gear
成长	Career
资产	Assets
胜利 · 将死对手	Victory · Checkmate
失败 · 被对手将死	Defeat · Checkmated
失败 · 你已认输	Defeat · You resigned
和棋 · 逼和	Draw · Stalemate
和棋 · 五十步规则	Draw · Fifty-move rule
和棋 · 三次重复局面	Draw · Threefold repetition
和棋 · 子力不足	Draw · Insufficient material
挑战超时 · 对局已冻结	Challenge timed out · Game frozen
对局已放弃	Game abandoned
你	You
白方	White
黑方	Black
● 等待开局	● Waiting to start
自由练习	Free play
选择“对弈”或“挑战”开始一局。	Choose Sparring or Challenge to start a game.
● 对手思考中	● Opponent thinking
● 对局进行中	● Game in progress
对手思考中…	Opponent is thinking…
你被将军了！请应将。	You are in check! Respond to it.
教练推荐的着法已标出。	The coach's suggested move is marked.
轮到你走棋。	Your move.
等待对手落子…	Waiting for the opponent…
● 对局结束	● Game over
本轮已领奖，请开启新一轮	Reward claimed. Start a new round
本轮进行中	Round in progress
新一轮	New round
暂无落子	No moves yet
胜利！	Victory!
惜败	Defeat
和棋	Draw
挑战超时	Challenge timed out
棋币	coins
经验	XP
星星	stars
领取奖励	Claim reward
再来一局	Play again
关闭	Close
待开始	Not started
进行中	In progress
已超时	Timed out
已达标	Goals met
未达成	Not met
今日完成	Done today
挑战已超时	Challenge timed out
达标用时	Time taken
本次挑战未达成	This attempt did not meet the goals
开始后按真实时间倒计时	Counts down in real time once started
查看当前任务	View current task
查看任务并开始	View task and start
获胜奖励	Win reward
白方先行	White moves first
黑方后手	Black moves second
随机	Random
对弈练习	Sparring practice
赚取棋币	Earn coins
不限时对局。获胜赢得棋币与经验，棋币用于购买普通装备。和棋奖励 40%。	Untimed games. Wins earn coins and XP, and coins buy standard gear. A draw pays 40%.
已拥有	Owned
卸下	Unequip
挂单中	Listed
暂无此类 NFT，可在资产市场购买。	No NFT of this kind yet. Buy one in the market.
装备库	Gear locker
普通装备用棋币购买，仅限本轮；NFT 永久持有，按件装备。每局开始时按装备结算提示与悔棋次数。	Standard gear is bought with coins for this round only; NFTs are yours permanently and equipped per copy. Hints and undos are set from your gear when each game starts.
已满级	Max level
已领取	Claimed
已结算	Settled
声音	Sound
音效	Sound effects
棋盘坐标	Board coordinates
落子动画	Move animation
棋手成长	Player career
对局	Games
胜	Wins
和	Draws
负	Losses
棋艺研究	Chess research
首达奖励 · 随阶段奖励结算	First-time bonuses · settled with a stage reward
成就	Achievements
偏好	Preferences
没有可用的教练提示了。	No coach hints left.
现在无法悔棋。	You cannot undo right now.
确认认输？	Resign this game?
继续对局	Keep playing
确认认输	Confirm resignation
挑战进行中，无法开始对弈。	A challenge is running, so sparring is unavailable.
无法开始挑战，请检查装备与时间。	The challenge could not start. Check your gear and the time.
挑战开始！倒计时已启动。	Challenge started! The clock is running.
暂时无法领取，请稍后再试。	Cannot claim right now. Try again shortly.
本阶段目标	Stage goals
装备检查	Gear check
返回	Back
开启新一轮	Start a new round
取消	Cancel
空白开局	Fresh start
预算不足，无法沿用	Budget too low to reuse
没有可沿用的装备	No gear to reuse
新一轮已开始，装备已按现价重新购置。	New round started. Your gear was repurchased at current prices.
先下好一盘棋	Play a good game first
棋境使用标准国际象棋规则，包括王车易位、吃过路兵、升变，以及将死、逼和、五十步和三次重复局面。你执白先行，也可以在对弈里选择黑方。	Chess Realm uses standard chess rules, including castling, en passant, promotion, checkmate, stalemate, the fifty-move rule and threefold repetition. You play White by default, or choose Black in Sparring.
棋币与 CRN	Coins and CRN
棋币是每一轮的经营资金，用于购买普通装备，只在对弈中赚取。CRN 是永久保留的奖励与交易代币，用于购买与交易棋具 NFT，并由每日阶段挑战发放。	Coins are each round's budget for standard gear, earned only by sparring. CRN is the permanent reward and trading token for chess NFTs, paid out by the daily stage challenges.
棋艺教练提供提示，悔棋沙漏撤回失误，战场视野标出危险，金库与学院提高对弈收益。棋子、棋盘和王冠是外观与荣誉。普通装备为同档 NFT 的 60%、75%、90% 效果。	Coaches give hints, rewind hourglasses take back mistakes, vision marks danger, and treasuries and academies raise sparring income. Pieces, boards and crowns are cosmetic. Standard gear gives 60%, 75% and 90% of the matching NFT effect.
每日五阶段	Five daily stages
阶段	Stage
时限	Time limit
奖励	Reward
阶段依次解锁，每阶段每天限领一次，北京时间 00:00 重置。每次领奖后需要开启新一轮才能挑战下一阶段。未完成的挑战可以带着装备反复重试。	Stages unlock in order, each can be claimed once a day, and they reset at 00:00 Beijing time. After each claim, start a new round for the next stage. Unfinished challenges can be retried with your gear.
钱包	Wallet
连接 MetaMask 并切换到 Ethereum Sepolia，可以使用链上 CRN、NFT 与市场；领奖时服务端会重放你的全部棋谱再签发凭证，改动本地数据无法铸造奖励。	Connect MetaMask on Ethereum Sepolia to use on-chain CRN, NFTs and the market. When you claim, the server replays every move before signing a voucher, so editing local data cannot mint rewards.
本地体验账户	Local demo accounts
两个本地棋手的棋局、棋币与资产相互独立，用来体验交易。连接钱包后使用链上账户。	Two local players have separate games, coins and assets so you can try trading. Connect a wallet to use an on-chain account.
棋手	Player
资产发行	Issuance
玩家挂单	Listings
我的 NFT	My NFTs
收藏	Favorites
交易动态	Activity
资产市场	Asset market
用 CRN 购买棋具 NFT，装备后永久使用，也可以挂单交易。	Buy chess NFTs with CRN, equip them for good, or list them for trade.
可用余额	Balance
全部类型	All types
全部品质	All tiers
一星	1 star
二星	2 stars
三星	3 stars
价格从低到高	Price: low to high
价格从高到低	Price: high to low
按名称	By name
取消挂单	Cancel listing
购买	Buy
挂单	List
在售挂单	Active listings
已发行	Issued
本机记录成交额	Trades recorded here
发行	Issued
上架	Listed
成交	Sold
暂无交易动态。	No activity yet.
没有符合条件的资产。	No assets match.
品质	Tier
发行价	Issue price
外观	Style
请先卸下装备，再挂单出售。	Unequip it before listing.
挂单出售	List for sale
售价（整数 CRN）	Price (whole CRN)
确认挂单	Confirm listing
无法成交，请检查余额与挂单状态。	The trade failed. Check your balance and the listing.
购买成功，NFT 已转入你的背包。	Purchase complete. The NFT is in your bag.
挂单已取消。	Listing cancelled.
请输入 1 到 1000000 之间的整数价格。	Enter a whole price from 1 to 1000000.
无法挂单，请先卸下装备。	Cannot list. Unequip it first.
已挂单，等待买家购买。	Listed. Waiting for a buyer.
棋币不足或已拥有更高档装备。	Not enough coins, or you already own a higher tier.
NFT 已装备。	NFT equipped.
无法装备：NFT 可能正在挂单。	Cannot equip. The NFT may be listed.
NFT 已卸下。	NFT unequipped.
成就奖励已到账。	Achievement reward received.
挑战时间到，对局已冻结。可重新开始挑战。	Time is up and the game is frozen. You can restart the challenge.
见习对手	Novice Opponent
初级对手	Junior Opponent
中级对手	Intermediate Opponent
高级对手	Advanced Opponent
大师对手	Master Opponent
棋境 · CHESS REALM	Chess Realm · CHESS REALM
棋境	Chess Realm
我的棋局	My games
棋艺手册	Handbook
简体中文	简体中文
CRN 王冠币	CRN Crown token
在棋境，落子成诗	In the Realm, every move is a verse
备好装备，迎战五阶段对手。每一步棋，都在书写你的棋路。	Ready your gear and face five stages of opponents. Every move writes your path.
今日阶段	Stages today
⇅ 翻转	⇅ Flip
💡 提示	💡 Hint
⏪ 悔棋	⏪ Undo
🏳 认输	🏳 Resign
棋谱	Moves
每日五阶段挑战	Five-stage daily challenge
装备就位后即可开始。	Start once your gear is ready.
新一轮 · 可沿用装备	New round · reuse gear
重新开始挑战 · 保留装备	Restart challenge · keep gear
领取 CRN 王冠币	Claim CRN
五个阶段依次解锁 · 每阶段限领一次	Five stages unlock in order · one claim per stage
下一阶段须开启新一轮 · 未完成可重试	Next stage needs a new round · retry if unfinished
北京时间 00:00 重置阶段 · 暂停、关页仍计时	Stages reset at 00:00 Beijing time · the clock keeps running when you close the page
我的棋具资产	My chess assets
已装备	Equipped
CRN 发行价合计	CRN at issue price
8 类棋具 · 22 种型号 · 教练、沙漏、视野与外观协同。	8 kinds · 22 models · coaches, hourglasses, vision and styles work together.
管理我的 NFT ↗	Manage my NFTs ↗
今日装备	Today's gear
普通装备用棋币 · NFT 按持有件数装备	Standard gear costs coins · NFTs are equipped per copy held
三思而后行，落子无悔。	Think thrice, move once.
原型体验版 · 模拟资产	Prototype · Simulated assets
切换为 English	Switch to English
升变为	Promote to
无	None
普通	Standard
空	Empty
未装备	Not equipped
尚未装备	Not equipped yet
挑战进行中，对弈已锁定	Challenge running, sparring locked
开始对弈	Start a game
开始新对局会放弃当前这一局。	Starting a new game abandons the current one.
选择对手强度与执子颜色。	Choose the opponent strength and your color.
本局将记为失败。	This game will count as a loss.
挑战倒计时仍在继续，可以重新开始挑战。	The challenge clock keeps running. You can restart the challenge.
对弈不扣除棋币。	Sparring never costs coins.
已有的 CRN、NFT、成长、已领阶段与今日进度都会保留；棋币重置为	Your CRN, NFTs, career, claimed stages and daily progress are kept. Coins reset to
上一轮装备	Last round's gear
去装备库	Go to gear locker
棋币不足	Not enough coins
请输入价格	Enter a price
搜索名称、类型或编号	Search name, type or ID
搜索	Search
类型	Type
最低价	Min price
最高价	Max price
排序	Sort
翻转棋盘	Flip board
教练提示	Coach hint
悔棋	Undo
认输	Resign
国际象棋棋盘	Chess board
今日五阶段奖励进度	Today's five-stage progress
升变	Promotion
可吃掉	Capturable
基础棋艺教练	Basic Coach
基础悔棋沙漏	Basic Rewind Hourglass
基础战场视野	Basic Vision
基础棋社金库	Basic Treasury
基础棋艺学院	Basic Academy
改良棋艺教练	Improved Coach
改良悔棋沙漏	Improved Rewind Hourglass
改良战场视野	Improved Vision
改良棋社金库	Improved Treasury
改良棋艺学院	Improved Academy
高效棋艺教练	Advanced Coach
高效悔棋沙漏	Advanced Rewind Hourglass
高效战场视野	Advanced Vision
高效棋社金库	Advanced Treasury
高效棋艺学院	Advanced Academy
`;
export const ENGLISH=Object.fromEntries(pairs.trim().split('\n').filter(Boolean).map(line=>line.split('\t')));
