const GLA_VISITS = [
  { name: '深圳', record: '2026年5月 · 第十四届GLA全球物流企业大会', source: 'https://www.glafamilyevent.com/en/conference-news/29', labelOffset: 0.035 },
  { name: '曼谷', record: '2026年10月 · 第十五届GLA全球物流企业大会', source: 'https://www.glafamilyevent.com/en/conference-news/42' },
  { name: '迪拜', record: '2025年5月 · 第十二届GLA全球物流企业大会', source: 'https://www.glafamilyevent.com/en/conference-news/37' },
  { name: '金边', record: '2019年6月 · 第七届GLA全球物流企业大会', source: 'https://project.glafamily.com/home/events/detail/id/389/title/2019-7th-GLA-Global-Logistics-Conference-Highlights-in-Cambodia.' },
  { name: '孟买', record: '2026年12月 · 印度国际货运与物流展（IICS）', source: 'https://be.linkedin.com/company/glafamily' },
  { name: '内罗毕', record: '2024年8月 · GLA非洲区域物流论坛', source: 'https://www.glafamily.com/en/news/2623/gla-hosts-africa-regional-logistics-forum-to-empower-african-enterprises-for-global-success' },
  {
    name: '郑州', lat: 34.7466, lon: 113.6254, country: '中国', region: '河南', timeZone: 'Asia/Shanghai',
    record: '2016年5月 · 第一届GLA全球物流企业大会',
    source: 'https://project.glafamily.com/home/events/detail/id/69/title/2016-GLA-Conference-during-25-27th/May-in-Zhengzhou,-China',
  },
  {
    name: '新德里', lat: 28.6139, lon: 77.2090, country: '印度', region: '德里国家首都辖区', timeZone: 'Asia/Kolkata',
    record: '2016年7月 · 第二届GLA全球物流企业大会',
    source: 'https://project.glafamily.com/home/events/detail/id/71/title/2016-GLA-Conference-in-27th/July--New-Delhi,-India',
  },
  {
    name: '上海', lat: 31.2304, lon: 121.4737, country: '中国', timeZone: 'Asia/Shanghai', labelOffset: 0.05,
    record: '2026年6月 · 亚洲物流双年展',
    source: 'https://www.youtube.com/watch?v=MgzqQ5OsMcI',
  },
  {
    name: '海口', lat: 20.0440, lon: 110.1999, country: '中国', region: '海南', timeZone: 'Asia/Shanghai', labelOffset: -0.04,
    record: '2023年11月 · 第九届GLA全球物流企业大会',
    source: 'https://project.glafamily.com/home/events/detail/id/2294/title/The-9th-GLA-Global-Logistics-Conference-2023%3A-Uniting-Logistics-Leaders-Worldwide-in-Hainan%2C-China',
  },
  {
    name: '北京', lat: 39.9042, lon: 116.4074, country: '中国', timeZone: 'Asia/Shanghai',
    record: '2025年7月 · 中国国际供应链促进博览会',
    source: 'https://www.glafamily.com/en/news/2947/gla-team-engages-at-3rd-china-international-supply-chain-expo',
  },
  {
    name: '长沙', lat: 28.2282, lon: 112.9388, country: '中国', region: '湖南', timeZone: 'Asia/Shanghai',
    record: '2025年6月 · 第四届中国—非洲经贸博览会',
    source: 'https://www.glafamily.com/en/news/2847/gla-dives-into-4th-chinaafrica-economic-and-trade-expo',
  },
  {
    name: '宁波', lat: 29.8683, lon: 121.5440, country: '中国', region: '浙江', timeZone: 'Asia/Shanghai', labelOffset: -0.055,
    record: '2026年11月 · 国际货运产业链博览会（WIFFA）',
    source: 'https://www.glafamilyevent.com/en/exhibition',
  },
  {
    name: '香港', lat: 22.3193, lon: 114.1694, country: '中国', timeZone: 'Asia/Hong_Kong', labelOffset: -0.055,
    record: '2025年6月 · TIACA执行峰会',
    source: 'https://project.glafamily.com/home/news/detail/id/2854/title/Empowering-Air-Logistics%3A-GLA-Participates-in-TIACA-Executive-Summit',
  },
  {
    name: '厦门', lat: 24.4798, lon: 118.0894, country: '中国', region: '福建', timeZone: 'Asia/Shanghai',
    record: '2025年7月 · 金砖国家与“一带一路”跨境电商合作交流会',
    source: 'https://project.glafamily.com/home/news/detail/id/2857/title/GLA-President-attends-major-cross-border-e-commerce-conference',
  },
  {
    name: '河内', lat: 21.0285, lon: 105.8542, country: '越南', timeZone: 'Asia/Ho_Chi_Minh', labelOffset: 0.055,
    record: '2025年10月 · FIATA世界大会',
    source: 'https://www.glafamily.com/en/news/2932/gla-global-co-exhibition-group-showcases-at-fiata-2025',
  },
  {
    name: '胡志明市', lat: 10.8231, lon: 106.6297, country: '越南', timeZone: 'Asia/Ho_Chi_Minh', labelOffset: -0.08,
    record: '2026年7–8月 · 越南国际物流展（VILOG）',
    source: 'https://www.linkedin.com/pulse/gla-vilog-2026-connecting-global-networks-southeast-asias-logistics-3oric',
  },
  {
    name: '雅加达', lat: -6.2088, lon: 106.8456, country: '印度尼西亚', timeZone: 'Asia/Jakarta',
    record: '2026年1月 · GLA印度尼西亚物流CEO论坛',
    source: 'https://glafamilyevent.com/en/conference-news/11',
  },
  {
    name: '吉隆坡', lat: 3.1390, lon: 101.6869, country: '马来西亚', timeZone: 'Asia/Kuala_Lumpur', labelOffset: 0.055,
    record: '2026年2月 · GLA走访物流企业',
    source: 'https://www.glafamily.com/en/news/3040/gla-visits-malaysia-to-enhance-global-logistics-cooperation',
  },
  {
    name: '新加坡', lat: 1.3521, lon: 103.8198, country: '新加坡', timeZone: 'Asia/Singapore', labelOffset: -0.05,
    record: '2026年11月 · 亚洲件杂货运输展（Breakbulk Asia）',
    source: 'https://cn.linkedin.com/in/jake-harlow-gla',
  },
  {
    name: '卡拉奇', lat: 24.8607, lon: 67.0011, country: '巴基斯坦', region: '信德省', timeZone: 'Asia/Karachi',
    record: '2026年8月 · GLA巴基斯坦物流交流之夜',
    source: 'https://www.linkedin.com/posts/acb-logistics-pak_acblogistics-gla-globallogisticsalliance-activity-7496460023632556032-Q5SX',
  },
  {
    name: '拉合尔', lat: 31.5497, lon: 74.3436, country: '巴基斯坦', region: '旁遮普省', timeZone: 'Asia/Karachi', labelOffset: 0.035,
    record: '2026年8月 · GLA到访并与巴基斯坦贸易发展局交流',
    source: 'https://www.linkedin.com/posts/tdapofficial_tdap-fiata-gla-activity-7499314954920017920--5-z',
  },
  {
    name: '利雅得', lat: 24.7136, lon: 46.6753, country: '沙特阿拉伯', region: '利雅得省', timeZone: 'Asia/Riyadh',
    record: '2024年10月 · GLA中东物流论坛',
    source: 'https://www.glafamily.com/en/news/2658/gla-expands-footprint-in-the-middle-east-gla-middle-east-logistics-forum-concludes-in-riyadh',
  },
  {
    name: '慕尼黑', lat: 48.1351, lon: 11.5820, country: '德国', region: '巴伐利亚州', timeZone: 'Europe/Berlin', labelOffset: 0.055,
    record: '2025年6月 · GLA欧洲物流区域论坛',
    source: 'https://c3.glafamily.com/en/gallery',
  },
  {
    name: '米兰', lat: 45.4642, lon: 9.1900, country: '意大利', region: '伦巴第大区', timeZone: 'Europe/Rome', labelOffset: -0.05,
    record: '2026年10月 · FIATA世界大会',
    source: 'https://www.glafamilyevent.com/en/exhibition',
  },
  {
    name: '伊斯坦布尔', lat: 41.0082, lon: 28.9784, country: '土耳其', timeZone: 'Europe/Istanbul',
    record: '2026年11月 · 伊斯坦布尔国际运输物流展（logitrans）',
    source: 'https://tt.linkedin.com/company/glafamily',
  },
  {
    name: '阿斯塔纳', lat: 51.1694, lon: 71.4491, country: '哈萨克斯坦', timeZone: 'Asia/Almaty',
    record: '2024年7月 · GLA到访并参加上合组织商务论坛',
    source: 'https://www.glafamily.com/en/news/2565/strengthening-ties-gla-presidents-strategic-visit-to-kazakhstan-participation-in-sco-business-forum',
  },
  {
    name: '圣保罗', lat: -23.5505, lon: -46.6333, country: '巴西', region: '圣保罗州', timeZone: 'America/Sao_Paulo',
    record: '2026年4月 · 南美国际物流展（Intermodal South America）',
    source: 'https://glafamilyevent.com/en/conference-news/28',
  },
  {
    name: '朱巴', lat: 4.8594, lon: 31.5713, country: '南苏丹', region: '中赤道州', timeZone: 'Africa/Juba',
    record: '2026年8月 · 第七届全球物流大会（GLC）',
    source: 'https://www.linkedin.com/posts/glafamily_gla-glaglobaltour-glc2026-activity-7500071880800927744-dR7R',
  },
];
