export interface GlossaryEntry {
  title: string;
  body: string;
  benchmark?: string;
}

export const GLOSSARY: Record<string, GlossaryEntry> = {
  MC: {
    title: 'Market Cap（子网流通市值）',
    body: '子网流通 Alpha 代币总量（alpha_out）× 当前 dTAO 池现货价格，折算为美元或 TAO。反映市场赋予该子网的整体估值体量。',
    benchmark: 'Mega ≥ $50M · Large $10M–$50M · Mid $2M–$10M · Small < $2M',
  },
  dTAO_Pool: {
    title: 'dTAO Pool（流动性池深度 · tao_in）',
    body: '锁定在该子网 AMM 交易池中的真实 TAO 数量。池子越深，大额质押/卖出时的价格滑点越小，也越难被小资金操控价格。',
    benchmark: 'Deep > 50,000 τ · Medium 5,000–50,000 τ · Shallow < 5,000 τ',
  },
  Health_Score: {
    title: 'Health Score（综合健康分 · 0–100）',
    body: '从 dTAO 质押者视角出发，综合去中心化程度（Top 3 & HHI）、反女巫控号、IP 独立性、Owner 截留比例与流动性深度计算的客观评分。',
    benchmark: 'Healthy 80–100 · Medium 55–79 · Challenge 40–65 · High Risk 0–45',
  },
  Miner_Score: {
    title: 'Miner Score（矿工准入分 · 0–100）',
    body: '衡量外部独立矿工进入该子网并获得真实激励的友好程度，越低表示越难挤入或被寡头/项目方封闭。',
    benchmark: 'Open 75–100 · Competitive 36–74 · Closed 0–35',
  },
  HHI_Index: {
    title: 'HHI Index（赫芬达尔集中度指数）',
    body: '经济学衡量市场垄断程度的标准指标，等于各冷钱包激励占比（百分比）的平方和，范围 0–10,000。数值越低越分散健康。',
    benchmark: '< 1,500 竞争健康 · 1,500–2,500 中度集中 · > 2,500 高度垄断 · 10,000 单人独吞',
  },
  Top3_Coldkey: {
    title: 'Top 3 Coldkey（前三大冷钱包激励占比）',
    body: '按主账户（Coldkey）归集后，排名前 3 的冷钱包合计拿走的矿工激励比例。即使某人用几十个矿工 UID 伪装，按冷钱包归集也会原形毕露。',
    benchmark: '≤ 50% 相对分散 · > 50% 存在集中或女巫刷分风险',
  },
  Owner_Share: {
    title: 'Owner Share（子网所有者自占激励）',
    body: '子网创建者冷钱包（owner_coldkey）直接拿走的矿工激励比例。部分子网会借此进行官方通缩销毁（Burn），但也有可能是项目方停摆自肥。',
    benchmark: '≥ 40% 将触发 Challenge Needed，进入乐观挑战核验 Burn 真实性',
  },
  Routing_Mode: {
    title: 'Routing Mode（矿工路由通信架构）',
    body: '区分矿工是否在链上公开服务器 IP：Onchain_Axon 表示矿工在链上广播公网 IP；Offchain_Routing 表示通过链下网关、模型仓库或 Commitments 协作（无链上 IP 属正常架构，不扣分）。',
  },
  Coldkeys: {
    title: 'Unique Coldkeys（独立冷钱包数）',
    body: '所有获得激励的活跃矿工背后去重后的主钱包数量。一个冷钱包可以挂载多个矿工 UID；如果矿工很多但冷钱包很少，说明存在批量多开。',
  },
  UIDs_Per_Coldkey: {
    title: 'UIDs / Coldkey（平均每钱包控号数）',
    body: '活跃矿工数 ÷ 独立冷钱包数。1.00× 表示完全“一钱包一矿工”，数值越高说明多开刷号现象越严重。',
    benchmark: '≥ 1.50× 且 Top 3 > 50% 时触发 Sybil_Farm 警报',
  },
  Max_UIDs_CK: {
    title: 'Max UIDs / CK（单钱包最大控号数）',
    body: '单个冷钱包在该子网中同时操控的最多活跃矿工 UID 数量。',
    benchmark: '≥ 10 个活跃 UID 直接触发 Sybil_Farm（重度女巫农场）标记',
  },
  Miners_Coldkeys: {
    title: 'Miners / Coldkeys（活跃矿工 / 独立冷钱包）',
    body: '左侧为当前有激励（incentive > 0）的活跃矿工 UID 总数，右侧为这些矿工背后去重后的独立冷钱包数。两者差距越大，多开女巫嫌疑越高。',
  },
  Access: {
    title: 'Miner Access（矿工准入评级）',
    body: '评估外部新矿工进入该子网挖矿的门槛：Open（开放竞争）、Competitive（竞争激烈/门槛较高）、Closed（被 Owner 或前三大寡头垄断，外部基本无收益空间）。',
  },
  Open: {
    title: 'Open（开放准入）',
    body: '活跃矿工充足（≥15）、激励分散（Top 3 < 45%）、无女巫/IP扎堆/Owner截留，外部矿工有真实公平竞争机会。',
  },
  Competitive: {
    title: 'Competitive（高竞争门槛）',
    body: '存在一定头部集中、活跃席位较少或技术门槛偏高，但尚未完全封闭，专业团队仍有博弈空间。',
  },
  Closed: {
    title: 'Closed（实质封闭）',
    body: 'Owner 占 ≥ 80%、或 Top 3 冷钱包占 ≥ 85%、或活跃矿工 ≤ 4 个，外部散户矿工几乎无法分得有效激励。',
  },
  Risk: {
    title: 'Risk（dTAO 质押避坑评级）',
    body: '基于链上客观规则自动生成的 4 级风险灯：Healthy（绿）、Medium Risk（黄）、Challenge Needed（橙）、High Risk（红）。',
  },
  Healthy: {
    title: 'Healthy（绿灯 · 相对健康）',
    body: '池深 ≥ 5,000 τ、前三大冷钱包占比 ≤ 50%、无女巫多开、无 IP 机房扎堆且无 Owner 大额截留。',
  },
  'Medium Risk': {
    title: 'Medium Risk（黄灯 · 中等风险）',
    body: '无明确作弊铁证，但存在以下之一：浅池（< 5,000 τ）、高门槛硬件寡头（如仅 ≤6 个独立大算力节点），或 Top 3 冷钱包集中度偏高（> 50%）。',
  },
  'Challenge Needed': {
    title: 'Challenge Needed（橙灯 · 待乐观挑战）',
    body: '子网所有者冷钱包拿走了 ≥ 40% 的矿工排放。在核验清楚这是“官方通缩销毁（Burn）”还是“项目方停摆自肥”之前，标记为待挑战争议态。',
  },
  'High Risk': {
    title: 'High Risk（红灯 · 高危雷区）',
    body: '触发明确链上异常：重度女巫多开农场（Sybil_Farm）、机房 IP 扎堆（IP_Cluster），或非深池中单个非 Owner 钱包独吞 > 80% 激励。',
  },
  Flags: {
    title: 'Flags（链上规则触发标签）',
    body: '由程序直接根据链上 metagraph 状态客观计算出的结构标签，不包含任何人工主观打分。',
  },
  Sybil_Farm: {
    title: 'Sybil_Farm（重度女巫农场）',
    body: '单个冷钱包控制 ≥ 10 个活跃矿工，或 Top 3 冷钱包 > 50% 且平均每冷钱包控号 ≥ 1.5×，呈现典型的工作室多开刷分特征。',
  },
  IP_Cluster: {
    title: 'IP_Cluster（机房 IP 扎堆）',
    body: '在链上广播有效 IP 的子网中（≥5 个有效 IP 矿工），去重独立 IP 率 < 40% 或单个 IP 挂载 ≥ 10 个矿工，表明大量节点跑在同一机房或伪造假 IP。',
  },
  Owner_Dominated_Challenge_Needed: {
    title: 'Owner_Dominated（项目方主导截留）',
    body: '子网 owner_coldkey 直接占据 ≥ 40% 矿工激励，需要通过乐观挑战流程核验其链上 Burn 销毁证明。',
  },
  Hardware_Oligopoly: {
    title: 'Hardware_Oligopoly（高门槛硬件寡头）',
    body: '活跃矿工 ≤ 6 个但接近 1:1 独立冷钱包且无 Owner 截留，通常代表重资产算力白名单/机构节点格局，而非女巫刷分（中性标签）。',
  },
  Offchain_Routing: {
    title: 'Offchain_Routing（链下调度架构）',
    body: '链上有效 Axon IP 矿工 < 5 个。现代 Bittensor 子网常采用链下 API 网关、Commitments 或模型仓库提交，属中性架构特征，不判为空壳。',
  },
  Onchain_Axon: {
    title: 'Onchain_Axon（链上 Axon 节点架构）',
    body: '至少有 5 个活跃矿工在链上公开广播了有效公网 IP，系统将对其执行独立 IP 率与单 IP 挂载扎堆检测。',
  },
  IP_Uniqueness: {
    title: 'IP Uniqueness（有效 IP 独立率）',
    body: '去重独立 IP 数 ÷ 上报有效 IP 的矿工数。100% 表示每个矿工使用完全独立的公网 IP；低于 40% 触发机房扎堆警报。',
  },
  Max_IP_Count: {
    title: 'Max / IP（单 IP 最大挂载矿工数）',
    body: '同一个公网 IP 下最多同时挂载的活跃矿工数量。≥ 10 个即触发 IP_Cluster 机房扎堆标签。',
  },
  dTAO_Staker: {
    title: 'dTAO Staker（质押/买币视角）',
    body: '默认按市值/流动性深度排序并突出风险评级与流动性池，帮助投资人快速避开女巫抛压盘与浅池陷阱。',
  },
  Miner_Access: {
    title: 'Miner Access（矿工入场视角）',
    body: '默认按矿工准入分排序，把 Open（开放竞争）子网置顶，帮助矿工筛选尚有真实博弈空间的赛道。',
  },
  Finney_Mainnet: {
    title: 'Finney Mainnet（Bittensor 主网）',
    body: 'Bittensor 生产主网名称。本页面全部数据直接从 Finney 主网公开 RPC 节点实时抓取，无第三方黑盒加工。',
  },
  Alpha_Price: {
    title: 'Alpha Price（子网代币现货价）',
    body: '子网专属 Alpha 代币相对 TAO 的 AMM 池内即时价格，等于 tao_in ÷ alpha_in。',
  },
  Optimistic_Challenge: {
    title: 'Optimistic Challenge（乐观挑战核验）',
    body: '借鉴 L2BEAT 风格的争议解决机制：当项目方拿走 ≥ 40% 排放时，挑战者可质押保证金发起挑战，要求项目方在 72 小时内提交可验证的链上 Burn 销毁证明。',
  },
};
