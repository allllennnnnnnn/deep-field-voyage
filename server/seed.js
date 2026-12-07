// =============================================================
// 种子数据：22 个星系 + 行星
// 修改本文件后执行 `npm run seed` 即可更新数据库中的星系/行星资料。
// 行星 id 需保持稳定，否则已有留言会失去关联：
//   行星 id = 星系 id * 100 + 序号（如 101、102…）
// visual 字段说明见 README「扩展指南」。
// =============================================================

const GALAXIES = [
  // ------------------------------------------------------------
  // 1. 银河系
  // ------------------------------------------------------------
  {
    id: 1,
    name: '银河系',
    catalog: 'Milky Way',
    type: '棒旋星系 SB(rs)bc',
    starName: '太阳',
    description:
      '太阳系所在的棒旋星系，直径约十万光年，拥有上千亿颗恒星。中心潜伏着约四百万倍太阳质量的人马座A*黑洞，太阳位于距中心约2.6万光年的猎户臂上。',
    position: [0, 8, 0],
    visual: {
      shape: 'barred',
      radius: 12,
      inclination: 60,
      positionAngle: 8,
      arms: 4,
      wind: 2.4,
      barLength: 0.28,
      coreColor: '#ffe2b4',
      diskColor: '#c6d9ff',
      hiiColor: '#ffa8c8',
      hiiBoost: 1.0
    },
    planets: [
      {
        id: 101,
        name: '地球',
        kind: 'ocean',
        colorA: '#2f6f96',
        colorB: '#e6f3fb',
        size: 0.55,
        orbit: 9.5,
        ring: 0,
        description:
          '银河系第三行星，也是目前已知唯一孕育生命的星球。约71%的表面被液态水覆盖，磁场与臭氧层共同抵御恒星风；这里是你此刻所在的位置。'
      },
      {
        id: 102,
        name: '火星',
        kind: 'desert',
        colorA: '#a85635',
        colorB: '#e2b58e',
        size: 0.45,
        orbit: 12.5,
        ring: 0,
        description:
          '太阳系第四行星，土壤富含氧化铁而呈红褐色。拥有太阳系最高的火山奥林匹斯山与最长的峡谷水手谷，两极储藏水冰与干冰，是人类深空探测的重点目标。'
      },
      {
        id: 103,
        name: '木星',
        kind: 'gas',
        colorA: '#d3b184',
        colorB: '#8b5b3d',
        size: 1.2,
        orbit: 16.5,
        ring: 0,
        description:
          '太阳系体积最大的行星，质量约为其余行星总和的两倍。主要成分为氢与氦，明暗相间的云带长期存在，大红斑是一处持续数百年的巨型风暴。'
      },
      {
        id: 104,
        name: '土星',
        kind: 'gas',
        colorA: '#e5d3a3',
        colorB: '#b09a6d',
        size: 1.05,
        orbit: 20.5,
        ring: 1,
        description:
          '太阳系密度最低的行星，以壮观的冰质环系闻名。环由无数冰粒与岩屑组成，厚度却往往不足百米；卫星泰坦拥有浓密的氮气大气与液态甲烷湖泊。'
      }
    ]
  },

  // ------------------------------------------------------------
  // 2. 仙女座 M31（附近视角更大，倾角较小）
  // ------------------------------------------------------------
  {
    id: 2,
    name: '仙女座M31',
    catalog: 'M31',
    type: '旋涡星系 SA(s)b',
    starName: '参考恒星',
    description:
      '距离约254万光年，是本星系群中最大的旋涡星系，直径约22万光年。它以每秒约110公里的速度接近银河系，预计约45亿年后两者将发生并合。',
    position: [-120, 30, -80],
    visual: {
      shape: 'spiral',
      radius: 14,
      inclination: 62,
      positionAngle: 40,
      arms: 2,
      wind: 3.2,
      coreColor: '#ffe6c2',
      diskColor: '#c9d9f2',
      hiiColor: '#ffb0c8',
      hiiBoost: 0.8
    },
    planets: [
      {
        id: 201,
        name: 'M31-b 熔岩行星',
        kind: 'lava',
        colorA: '#e0562f',
        colorB: '#231009',
        size: 0.55,
        orbit: 8.5,
        ring: 0,
        description:
          '距母恒星极近的高温岩质世界，潮汐锁定使昼半球长期灼烧。光谱显示其大气含钠与硅酸盐蒸气，表面可能遍布冷却后的玻璃质熔岩。'
      },
      {
        id: 202,
        name: 'M31-c 海洋行星',
        kind: 'ocean',
        colorA: '#3e7a9d',
        colorB: '#dff0f7',
        size: 0.8,
        orbit: 12.5,
        ring: 0,
        description:
          '位于宜居带冷缘的候选水世界，凌星光谱出现明显的水汽吸收。若云层稳定，这颗行星可能拥有覆盖全球的浅海与温和的季节循环。'
      },
      {
        id: 203,
        name: 'M31-d 气态巨行星',
        kind: 'gas',
        colorA: '#d0a878',
        colorB: '#7a5638',
        size: 1.25,
        orbit: 17.5,
        ring: 1,
        description:
          '一颗轨道偏心的环带巨行星，质量约为木星的两倍。云层中检测到甲烷与氨，整体呈琥珀色，环系由暗色冰屑构成，宽度超过行星半径的七倍。'
      }
    ]
  },

  // ------------------------------------------------------------
  // 3. 三角座 M33
  // ------------------------------------------------------------
  {
    id: 3,
    name: '三角座M33',
    catalog: 'M33',
    type: '旋涡星系 SA(s)cd',
    starName: '参考恒星',
    description:
      '本星系群第三大星系，距离约273万光年，拥有约400亿颗恒星。它正面朝向地球，旋臂松散而不对称，内部的NGC 604是已知最大的恒星形成区之一。',
    position: [-152, -8, -62],
    visual: {
      shape: 'spiral',
      radius: 8.5,
      inclination: 32,
      positionAngle: 115,
      arms: 2,
      wind: 2.3,
      flocculent: true,
      coreColor: '#ffddb0',
      diskColor: '#cfe4ff',
      hiiColor: '#ffa6c6',
      hiiBoost: 2.0
    },
    planets: [
      {
        id: 301,
        name: 'M33-b 冰质行星',
        kind: 'ice',
        colorA: '#cfe3ef',
        colorB: '#7d9cb4',
        size: 0.6,
        orbit: 9,
        ring: 0,
        description:
          '远离母恒星的冰封世界，表面温度约零下180摄氏度。冰壳下可能存在由潮汐加热维持的液态水层，是观测冰火山活动的理想目标。'
      },
      {
        id: 302,
        name: 'M33-c 岩质行星',
        kind: 'rocky',
        colorA: '#9a938a',
        colorB: '#ded6c8',
        size: 0.5,
        orbit: 12.5,
        ring: 0,
        description:
          '一颗几乎没有大气的裸岩行星，表面布满撞击坑与玄武岩平原。白昼侧的反射率极低，暗如煤块，只有晨昏交界处泛着微光。'
      },
      {
        id: 303,
        name: 'M33-d 气态巨行星',
        kind: 'gas',
        colorA: '#c2b39e',
        colorB: '#6f5b47',
        size: 1.1,
        orbit: 17,
        ring: 0,
        description:
          '轨道稳定的暖巨行星，云顶温度约300摄氏度。观测显示其大气存在高速纬向风，云带被拉成细长的银灰色条纹。'
      }
    ]
  },

  // ------------------------------------------------------------
  // 4. 大麦哲伦星系
  // ------------------------------------------------------------
  {
    id: 4,
    name: '大麦哲伦星系',
    catalog: 'LMC',
    type: '不规则星系 SB(s)m',
    starName: '参考恒星',
    description:
      '银河系最大的卫星星系，距离约16万光年，呈棒状不规则形态。它拥有活跃的恒星形成区蜘蛛星云，并与小麦哲伦星系之间以气体桥相连。',
    position: [58, -8, 38],
    visual: {
      shape: 'irregular',
      radius: 7.5,
      inclination: 50,
      positionAngle: -30,
      arms: 1,
      wind: 2.8,
      barLength: 0.55,
      coreColor: '#ffe2b0',
      diskColor: '#cddfff',
      hiiColor: '#ff9fc0',
      hiiBoost: 2.2,
      labelOffset: [18, -14]
    },
    planets: [
      {
        id: 401,
        name: 'LMC-b 沙漠行星',
        kind: 'desert',
        colorA: '#c08a58',
        colorB: '#ecd6b0',
        size: 0.55,
        orbit: 8.5,
        ring: 0,
        description:
          '位于母恒星宜居带内的干燥世界，表面覆盖铁钙质沙丘。微弱大气造成剧烈的昼夜温差，夜间可能出现薄霜。'
      },
      {
        id: 402,
        name: 'LMC-c 海洋行星',
        kind: 'ocean',
        colorA: '#356f88',
        colorB: '#d9edf5',
        size: 0.75,
        orbit: 12,
        ring: 0,
        description:
          '一颗温暖的寡营养海洋行星，水体呈深青色。若存在浮游生物，它们可能在大气中留下微弱的氧光谱信号。'
      },
      {
        id: 403,
        name: 'LMC-d 冰质行星',
        kind: 'ice',
        colorA: '#c6dde9',
        colorB: '#7896ab',
        size: 0.65,
        orbit: 16,
        ring: 0,
        description:
          '轨道较远的冰巨星，主要成分为水冰与氨冰。表面风速极高，云带呈淡蓝色，整体亮度低于母恒星百万分之一。'
      }
    ]
  },

  // ------------------------------------------------------------
  // 5. 小麦哲伦星系
  // ------------------------------------------------------------
  {
    id: 5,
    name: '小麦哲伦星系',
    catalog: 'SMC',
    type: '不规则星系 SB(s)m pec',
    starName: '参考恒星',
    description:
      '银河系的伴星系，距离约20万光年，形态不规则且被潮汐拉长。它金属丰度低、气体丰富，是研究早期宇宙恒星形成的重要样本。',
    position: [80, -22, 54],
    visual: {
      shape: 'irregular',
      radius: 5.5,
      inclination: 62,
      positionAngle: 55,
      arms: 0,
      barLength: 0.4,
      coreColor: '#ffe6ba',
      diskColor: '#cbd9ea',
      hiiColor: '#ffa8c4',
      hiiBoost: 1.6,
      labelOffset: [22, 12]
    },
    planets: [
      {
        id: 501,
        name: 'SMC-b 岩质行星',
        kind: 'rocky',
        colorA: '#8f8a82',
        colorB: '#d3cabd',
        size: 0.45,
        orbit: 8,
        ring: 0,
        description:
          '贫金属星族的古老岩质行星，表面以斜长岩为主。它缺乏大气保护，微陨石撞击在表面缓慢雕刻出细密麻点。'
      },
      {
        id: 502,
        name: 'SMC-c 冰质行星',
        kind: 'ice',
        colorA: '#c9dce8',
        colorB: '#7f9fb2',
        size: 0.6,
        orbit: 11.5,
        ring: 0,
        description:
          '一颗轨道倾斜的小冰星，表面覆盖层层叠叠的旧冰。赤道地区存在由升华与再凝结形成的浅谷。'
      },
      {
        id: 503,
        name: 'SMC-d 气态巨行星',
        kind: 'gas',
        colorA: '#cbb99e',
        colorB: '#7c644b',
        size: 0.95,
        orbit: 15.5,
        ring: 0,
        description:
          '一颗低密度暖木星，轨道周期仅四十余天。它膨胀的大气在母恒星照射下缓慢逃逸，形成淡淡的尾迹。'
      }
    ]
  },

  // ------------------------------------------------------------
  // 6. M32
  // ------------------------------------------------------------
  {
    id: 6,
    name: 'M32',
    catalog: 'M32',
    type: '紧凑椭圆星系 E2',
    starName: '参考恒星',
    description:
      '仙女座星系的致密卫星星系，距离约265万光年，属于紧凑型椭圆星系。它的核心异常明亮，可能曾被仙女座星系剥离外围恒星。',
    position: [-100, 44, -64],
    visual: {
      shape: 'elliptical',
      radius: 4.5,
      inclination: 18,
      positionAngle: 20,
      axisRatio: 0.9,
      coreColor: '#ffe8c6',
      diskColor: '#f3dfbc',
      labelOffset: [28, -18]
    },
    planets: [
      {
        id: 601,
        name: 'M32-b 熔岩行星',
        kind: 'lava',
        colorA: '#cf4b2c',
        colorB: '#1f0e08',
        size: 0.45,
        orbit: 7.5,
        ring: 0,
        description:
          '紧贴母恒星的残骸行星，表面覆满冷凝熔岩。公转周期不足两日，日面温度足以熔化铅。'
      },
      {
        id: 602,
        name: 'M32-c 岩质行星',
        kind: 'rocky',
        colorA: '#8c857b',
        colorB: '#d5cbbb',
        size: 0.5,
        orbit: 10.5,
        ring: 0,
        description:
          '高密度铁核行星，磁场强于地球数倍。极区出现稳定极光，赤道地区则被持续的电离尘暴覆盖。'
      },
      {
        id: 603,
        name: 'M32-d 冰质行星',
        kind: 'ice',
        colorA: '#c3d7e4',
        colorB: '#7593a8',
        size: 0.55,
        orbit: 14,
        ring: 0,
        description:
          '位于冻结线外的冰质世界，表面反射率极高。深处可能存在盐分液态水，成为探寻微生物的候选地。'
      }
    ]
  },

  // ------------------------------------------------------------
  // 7. M110
  // ------------------------------------------------------------
  {
    id: 7,
    name: 'M110',
    catalog: 'M110',
    type: '矮椭圆星系 E6 pec',
    starName: '参考恒星',
    description:
      '仙女座星系的第二大卫星星系，属于矮椭圆星系。它形状扁平、表面亮度低，内部几乎不含冷气体，几乎没有新生恒星。',
    position: [-140, 16, -98],
    visual: {
      shape: 'elliptical',
      radius: 6,
      inclination: 30,
      positionAngle: -15,
      axisRatio: 0.55,
      coreColor: '#ffe7c4',
      diskColor: '#eed8b6',
      labelOffset: [-26, 16]
    },
    planets: [
      {
        id: 701,
        name: 'M110-b 冰质行星',
        kind: 'ice',
        colorA: '#cfe6ef',
        colorB: '#7c9db2',
        size: 0.55,
        orbit: 8.5,
        ring: 0,
        description:
          '一颗表面布满霜裂的冰星，冰壳呈现淡淡的青蓝色。微弱的内热维持着数公里厚的软冰层。'
      },
      {
        id: 702,
        name: 'M110-c 岩质行星',
        kind: 'rocky',
        colorA: '#938c84',
        colorB: '#d6cec2',
        size: 0.5,
        orbit: 12,
        ring: 0,
        description:
          '表面覆盖富碳物质的暗色岩质行星，撞击坑边缘露出较亮的硅酸盐岩层。它几乎没有大气。'
      },
      {
        id: 703,
        name: 'M110-d 气态巨行星',
        kind: 'gas',
        colorA: '#c7b296',
        colorB: '#7a6147',
        size: 1.05,
        orbit: 16.5,
        ring: 0,
        description:
          '一颗冷巨行星，云层以甲烷为主，呈柔和的海蓝色。观测到周期性热斑，可能由内部对流引起。'
      }
    ]
  },

  // ------------------------------------------------------------
  // 8. M51 涡状星系（含伴星系 NGC 5195）
  // ------------------------------------------------------------
  {
    id: 8,
    name: 'M51涡状星系',
    catalog: 'M51',
    type: '旋涡星系 SA(s)bc',
    starName: '参考恒星',
    description:
      '著名的正面旋涡星系，距离约2300万光年，与伴星系NGC 5195相互缠绕。1845年罗斯伯爵在这里首次辨认出旋涡结构，是星系天文学的里程碑。',
    position: [-42, 58, -208],
    visual: {
      shape: 'pair',
      radius: 11,
      inclination: 22,
      positionAngle: 25,
      arms: 2,
      wind: 3.6,
      coreColor: '#ffe4c0',
      diskColor: '#c9dcff',
      hiiColor: '#ffa6c4',
      hiiBoost: 1.2,
      companion: {
        distance: 1.45,
        radius: 0.24,
        angle: 55,
        color: '#ffe4b8',
        shape: 'elliptical'
      },
      bridge: true
    },
    planets: [
      {
        id: 801,
        name: 'M51-b 气态巨行星',
        kind: 'gas',
        colorA: '#d8b98a',
        colorB: '#86603f',
        size: 1.2,
        orbit: 10,
        ring: 0,
        description:
          '位于热区的巨行星，云带被高温压成平滑的条纹。它巨大的磁层与母恒星风相互作用，产生稳定的射电辐射。'
      },
      {
        id: 802,
        name: 'M51-c 海洋行星',
        kind: 'ocean',
        colorA: '#2f7a95',
        colorB: '#dbeef7',
        size: 0.8,
        orbit: 14,
        ring: 0,
        description:
          '一颗覆盖全球海洋的蓝色行星，云系呈旋涡状分布。大气水汽含量高，海洋深度可能超过数十公里。'
      },
      {
        id: 803,
        name: 'M51-d 冰质行星',
        kind: 'ice',
        colorA: '#c8deea',
        colorB: '#7593a9',
        size: 0.65,
        orbit: 18,
        ring: 0,
        description:
          '远离母恒星的冰巨星，表面温度接近零下200摄氏度。轨道离心率较大，季节性蒸发使表面出现稀薄雾霾。'
      }
    ]
  },

  // ------------------------------------------------------------
  // 9. M104 草帽星系（侧视 + 尘埃带）
  // ------------------------------------------------------------
  {
    id: 9,
    name: 'M104草帽星系',
    catalog: 'M104',
    type: '旋涡星系 SA(s)a（侧视）',
    starName: '参考恒星',
    description:
      '侧向面对地球的旋涡星系，距离约2930万光年。巨大核球与横贯中央的尘埃带组成草帽般的轮廓，尘埃带遮挡了星系盘后方的星光。',
    position: [188, -42, 118],
    visual: {
      shape: 'edgeon',
      radius: 10,
      inclination: 87,
      positionAngle: 4,
      coreColor: '#ffe1b0',
      diskColor: '#dfe6f0',
      hiiColor: '#ffc2a0',
      hiiBoost: 0.5,
      dust: { type: 'ring', strength: 0.9, radius: 0.55, thickness: 0.08 }
    },
    planets: [
      {
        id: 901,
        name: 'M104-b 岩质行星',
        kind: 'rocky',
        colorA: '#978d80',
        colorB: '#d9cfc0',
        size: 0.5,
        orbit: 8.5,
        ring: 0,
        description:
          '干燥的岩质世界，表面被砂砾与撞击角砾覆盖。光谱显示其富含橄榄石，可能是一颗被剥离了幔层的残骸。'
      },
      {
        id: 902,
        name: 'M104-c 沙漠行星',
        kind: 'desert',
        colorA: '#c98f5b',
        colorB: '#eed8b3',
        size: 0.6,
        orbit: 12.5,
        ring: 0,
        description:
          '受母恒星强烈照射的沙漠世界，尘暴可持续数周。夜面降温迅速，早晨常见薄霜与雾。'
      },
      {
        id: 903,
        name: 'M104-d 气态巨行星',
        kind: 'gas',
        colorA: '#c9b28f',
        colorB: '#765d42',
        size: 1.15,
        orbit: 17,
        ring: 1,
        description:
          '一颗带有薄环的冷巨行星，大气以氢和氦为主。云顶呈奶油色，环系颗粒细小，亮度很低。'
      }
    ]
  },

  // ------------------------------------------------------------
  // 10. M101 风车星系
  // ------------------------------------------------------------
  {
    id: 10,
    name: 'M101风车星系',
    catalog: 'M101',
    type: '旋涡星系 SAB(rs)cd',
    starName: '参考恒星',
    description:
      '正面朝向地球的大旋涡星系，直径约17万光年。旋臂因与伴星系相互作用而不对称，散布着大量明亮的恒星形成区。',
    position: [-32, 28, -148],
    visual: {
      shape: 'spiral',
      radius: 13,
      inclination: 16,
      positionAngle: -35,
      arms: 3,
      wind: 2.4,
      flocculent: true,
      coreColor: '#ffdfae',
      diskColor: '#cfe2ff',
      hiiColor: '#ffa2c4',
      hiiBoost: 1.6
    },
    planets: [
      {
        id: 1001,
        name: 'M101-b 海洋行星',
        kind: 'ocean',
        colorA: '#357c9c',
        colorB: '#def0f8',
        size: 0.75,
        orbit: 9.5,
        ring: 0,
        description:
          '一颗温暖的浅海行星，光谱中氧与水的信号同时出现。稠密云层反照率高，从远处看呈柔和的蓝白色。'
      },
      {
        id: 1002,
        name: 'M101-c 冰质行星',
        kind: 'ice',
        colorA: '#d0e5ef',
        colorB: '#7f9fb4',
        size: 0.6,
        orbit: 13,
        ring: 0,
        description:
          '被厚冰层包裹的遥远行星，表面存在由压力融水形成的滑移纹路。地下的海洋可能富含盐分。'
      },
      {
        id: 1003,
        name: 'M101-d 气态巨行星',
        kind: 'gas',
        colorA: '#d5b389',
        colorB: '#8a6343',
        size: 1.25,
        orbit: 17.5,
        ring: 0,
        description:
          '一颗典型的气态巨行星，赤道带风向相反，形成明显的彩色条带。观测到持续数年的风暴涡旋。'
      }
    ]
  },

  // ------------------------------------------------------------
  // 11. M63 向日葵星系
  // ------------------------------------------------------------
  {
    id: 11,
    name: 'M63向日葵星系',
    catalog: 'M63',
    type: '旋涡星系 SA(rs)bc',
    starName: '参考恒星',
    description:
      '距离约2950万光年，旋臂细碎蓬松如向日葵花瓣。深空观测发现它拥有延伸极远的恒星流，暗示过去曾吞并较小的星系。',
    position: [8, 56, -196],
    visual: {
      shape: 'spiral',
      radius: 9,
      inclination: 50,
      positionAngle: 100,
      arms: 2,
      wind: 2.2,
      flocculent: true,
      coreColor: '#ffe2b2',
      diskColor: '#cfe0f5',
      hiiColor: '#ffabc8',
      hiiBoost: 1.0
    },
    planets: [
      {
        id: 1101,
        name: 'M63-b 沙漠行星',
        kind: 'desert',
        colorA: '#bd8554',
        colorB: '#e9d2ad',
        size: 0.55,
        orbit: 8.5,
        ring: 0,
        description:
          '一颗被铁锈色沙尘覆盖的行星，大气稀薄，昼夜温差超过两百度。季风季节会扬起高耸的尘墙。'
      },
      {
        id: 1102,
        name: 'M63-c 岩质行星',
        kind: 'rocky',
        colorA: '#938b81',
        colorB: '#d8cfc3',
        size: 0.5,
        orbit: 12,
        ring: 0,
        description:
          '小型岩质行星，表面裸露着灰色玄武岩。一次古代撞击可能剥离了它的大部分地壳。'
      },
      {
        id: 1103,
        name: 'M63-d 冰质行星',
        kind: 'ice',
        colorA: '#c7dce8',
        colorB: '#7694a9',
        size: 0.6,
        orbit: 15.5,
        ring: 0,
        description:
          '轨道偏心率较大的冰星，近日点时表面部分冰层直接升华，形成短暂的稀薄大气。'
      }
    ]
  },

  // ------------------------------------------------------------
  // 12. M81 波德星系
  // ------------------------------------------------------------
  {
    id: 12,
    name: 'M81波德星系',
    catalog: 'M81',
    type: '旋涡星系 SA(s)ab',
    starName: '参考恒星',
    description:
      '距离约1180万光年的大旋涡星系，与M82组成著名的相互作用星系对。它的旋臂结构完整，核心明亮，周围可见潮汐扰动形成的微弱尘埃桥。',
    position: [118, 48, -160],
    visual: {
      shape: 'spiral',
      radius: 10,
      inclination: 40,
      positionAngle: 30,
      arms: 2,
      wind: 3.4,
      coreColor: '#ffe2b6',
      diskColor: '#cbddf7',
      hiiColor: '#ffaec8',
      hiiBoost: 1.0
    },
    planets: [
      {
        id: 1201,
        name: 'M81-b 冰质行星',
        kind: 'ice',
        colorA: '#cfe4ef',
        colorB: '#7d9cb2',
        size: 0.6,
        orbit: 9,
        ring: 0,
        description:
          '表面覆盖洁净冰层的行星，反照率接近金星。极区存在干冰的季节性沉积。'
      },
      {
        id: 1202,
        name: 'M81-c 海洋行星',
        kind: 'ocean',
        colorA: '#316f8c',
        colorB: '#d9edf6',
        size: 0.8,
        orbit: 13,
        ring: 0,
        description:
          '一颗温和的海洋世界，大气以氮和二氧化碳为主。厚云层之下可能分布着群岛与浅海。'
      },
      {
        id: 1203,
        name: 'M81-d 气态巨行星',
        kind: 'gas',
        colorA: '#d3b287',
        colorB: '#85603f',
        size: 1.2,
        orbit: 17.5,
        ring: 0,
        description:
          '轨道周期约十二年，云带呈棕金色。它的引力扰动使内侧轨道上存在一条显著的小行星带。'
      }
    ]
  },

  // ------------------------------------------------------------
  // 13. M82 雪茄星系（侧视星暴 + 红色喷流）
  // ------------------------------------------------------------
  {
    id: 13,
    name: 'M82雪茄星系',
    catalog: 'M82',
    type: '星暴星系 I0（侧视）',
    starName: '参考恒星',
    description:
      '侧向面对地球的星暴星系，距离约1200万光年。它与M81的引力交锋触发了剧烈恒星形成，星风与超新星喷流从盘面两侧喷涌而出。',
    position: [140, 38, -176],
    visual: {
      shape: 'edgeon',
      radius: 8,
      inclination: 88,
      positionAngle: 78,
      coreColor: '#ffd7a3',
      diskColor: '#e3d8c8',
      hiiColor: '#ff7a4d',
      hiiBoost: 1.4,
      filaments: true,
      filamentColor: '#ff7448',
      dust: { type: 'band', strength: 0.55, radius: 0.75, thickness: 0.06 },
      labelOffset: [30, -16]
    },
    planets: [
      {
        id: 1301,
        name: 'M82-b 岩质行星',
        kind: 'rocky',
        colorA: '#8f8579',
        colorB: '#d7cabb',
        size: 0.45,
        orbit: 8,
        ring: 0,
        description:
          '被高能辐射持续冲刷的岩质行星，表面矿物发生暗化。大气几乎完全剥离，仅存微量氩气。'
      },
      {
        id: 1302,
        name: 'M82-c 熔岩行星',
        kind: 'lava',
        colorA: '#d94f2d',
        colorB: '#241008',
        size: 0.55,
        orbit: 11.5,
        ring: 0,
        description:
          '星暴活动强烈区域中的熔岩世界，表面裂隙纵横。高速星风与辐射使大气持续电离，呈现淡橙色辉光。'
      },
      {
        id: 1303,
        name: 'M82-d 气态巨行星',
        kind: 'gas',
        colorA: '#c6a87f',
        colorB: '#745435',
        size: 1.1,
        orbit: 16,
        ring: 0,
        description:
          '一颗低反射率的巨行星，云层吸收大量紫外辐射。观测到异常强劲的极区风暴。'
      }
    ]
  },

  // ------------------------------------------------------------
  // 14. M87（喷流 + 球状星团）
  // ------------------------------------------------------------
  {
    id: 14,
    name: 'M87',
    catalog: 'M87',
    type: '超巨椭圆星系 E0-1',
    starName: '参考恒星',
    description:
      '室女座星系团中心的超巨椭圆星系，距离约5350万光年。它拥有约65亿倍太阳质量的黑洞——人类拍摄到的第一张黑洞照片的主角，并喷射出绵延数千光年的相对论性喷流。',
    position: [228, 62, 42],
    visual: {
      shape: 'elliptical',
      radius: 12,
      inclination: 22,
      positionAngle: 0,
      axisRatio: 0.92,
      coreColor: '#ffe3b6',
      diskColor: '#f0ddba',
      jet: true,
      globulars: true
    },
    planets: [
      {
        id: 1401,
        name: 'M87-b 气态巨行星',
        kind: 'gas',
        colorA: '#b7a68d',
        colorB: '#5f4c37',
        size: 1.35,
        orbit: 10.5,
        ring: 0,
        description:
          '位于巨大椭圆星系深处的巨行星，云层厚重，呈灰褐色。母星系的强辐射使其高层大气长期发出微弱紫外光。'
      },
      {
        id: 1402,
        name: 'M87-c 冰质行星',
        kind: 'ice',
        colorA: '#c9dde9',
        colorB: '#7c9bb0',
        size: 0.7,
        orbit: 15,
        ring: 0,
        description:
          '一颗纯净的冰巨星，表面呈现淡青色。由于周围恒星密度高，其夜面也保持微弱的星光照明。'
      },
      {
        id: 1403,
        name: 'M87-d 岩质行星',
        kind: 'rocky',
        colorA: '#8d867c',
        colorB: '#d3c9bb',
        size: 0.55,
        orbit: 19,
        ring: 0,
        description:
          '古老的岩质行星，表面陨石坑密度极高。它的星体化学显示其形成于星系早期，几乎不含重元素。'
      }
    ]
  },

  // ------------------------------------------------------------
  // 15. M83 南风车星系
  // ------------------------------------------------------------
  {
    id: 15,
    name: 'M83南风车星系',
    catalog: 'M83',
    type: '棒旋星系 SAB(s)c',
    starName: '参考恒星',
    description:
      '距离约1500万光年的棒旋星系，正面朝向地球。旋臂上散布大量粉色电离氢区，近百年内记录到多次超新星爆发。',
    position: [-192, -55, 132],
    visual: {
      shape: 'barred',
      radius: 10.5,
      inclination: 26,
      positionAngle: 60,
      arms: 2,
      wind: 3.0,
      barLength: 0.22,
      coreColor: '#ffe2b4',
      diskColor: '#cddfff',
      hiiColor: '#ff9ec2',
      hiiBoost: 1.4
    },
    planets: [
      {
        id: 1501,
        name: 'M83-b 海洋行星',
        kind: 'ocean',
        colorA: '#2f7393',
        colorB: '#d8eef7',
        size: 0.8,
        orbit: 9.5,
        ring: 0,
        description:
          '一颗潮汐受热的海洋世界，海水温度适中。云层呈螺旋状，可能由行星表面蒸发的盐雾驱动。'
      },
      {
        id: 1502,
        name: 'M83-c 沙漠行星',
        kind: 'desert',
        colorA: '#c28a56',
        colorB: '#edd6b0',
        size: 0.6,
        orbit: 13,
        ring: 0,
        description:
          '狭长的沙漠行星，大气中悬浮大量硅酸盐尘。尘暴季节会遮蔽整个行星表面。'
      },
      {
        id: 1503,
        name: 'M83-d 气态巨行星',
        kind: 'gas',
        colorA: '#d2b085',
        colorB: '#82603f',
        size: 1.15,
        orbit: 17,
        ring: 0,
        description:
          '带有明亮云带的暖巨行星，内部热流强于吸收的星光。红外波段可观测到持续的热斑与波状云纹。'
      }
    ]
  },

  // ------------------------------------------------------------
  // 16. NGC 5128 半人马座A（尘埃带横贯）
  // ------------------------------------------------------------
  {
    id: 16,
    name: 'NGC5128半人马座A',
    catalog: 'NGC5128',
    type: '奇特椭圆/透镜星系 S0 pec',
    starName: '参考恒星',
    description:
      '距离约1200万光年的奇特星系，兼具椭圆与旋涡特征。一条厚重的尘埃带横贯明亮的主体，中心是强大的射电源，由约5500万倍太阳质量的黑洞驱动。',
    position: [-218, -72, 106],
    visual: {
      shape: 'elliptical',
      radius: 9.5,
      inclination: 42,
      positionAngle: 20,
      axisRatio: 0.8,
      coreColor: '#ffe4b8',
      diskColor: '#efdcb8',
      dust: { type: 'band', strength: 0.95, radius: 0.95, thickness: 0.1, angle: 25 }
    },
    planets: [
      {
        id: 1601,
        name: 'NGC5128-b 岩质行星',
        kind: 'rocky',
        colorA: '#8a8074',
        colorB: '#d4c8b9',
        size: 0.5,
        orbit: 8.5,
        ring: 0,
        description:
          '贫水的岩质世界，表面有大量由撞击熔融形成的玻璃质斑点。大气稀薄，仅以微量二氧化碳为主。'
      },
      {
        id: 1602,
        name: 'NGC5128-c 冰质行星',
        kind: 'ice',
        colorA: '#c7dce8',
        colorB: '#7897ac',
        size: 0.65,
        orbit: 12.5,
        ring: 0,
        description:
          '轨道外围的冰质行星，冰壳下可能存在盐水层。其表面裂纹方向一致，提示古老的潮汐应力。'
      },
      {
        id: 1603,
        name: 'NGC5128-d 气态巨行星',
        kind: 'gas',
        colorA: '#c9ad83',
        colorB: '#78603f',
        size: 1.2,
        orbit: 17,
        ring: 1,
        description:
          '一颗被暗尘环环绕的巨行星，云顶温度约150摄氏度。环系颗粒反射率低，只在侧向光照下隐约可见。'
      }
    ]
  },

  // ------------------------------------------------------------
  // 17. M102 纺锤星系
  // ------------------------------------------------------------
  {
    id: 17,
    name: 'M102纺锤星系',
    catalog: 'M102',
    type: '透镜状星系 S0（侧视）',
    starName: '参考恒星',
    description:
      '也编号NGC 5866，距离约4400万光年的侧向盘状星系。细长的尘埃带将星系劈成两半，形态如纺锤；它的实际归属与距离至今仍有争议。',
    position: [112, 82, -104],
    visual: {
      shape: 'edgeon',
      radius: 7.5,
      inclination: 89,
      positionAngle: 8,
      coreColor: '#ffe6bd',
      diskColor: '#e6e6e6',
      hiiColor: '#ffc8a8',
      hiiBoost: 0.3,
      dust: { type: 'ring', strength: 0.85, radius: 0.5, thickness: 0.07 }
    },
    planets: [
      {
        id: 1701,
        name: 'M102-b 岩质行星',
        kind: 'rocky',
        colorA: '#968c7e',
        colorB: '#d9cebf',
        size: 0.5,
        orbit: 8,
        ring: 0,
        description:
          '小型高密度行星，表面覆盖深色玄武岩。昼夜温差大，岩石风化缓慢。'
      },
      {
        id: 1702,
        name: 'M102-c 沙漠行星',
        kind: 'desert',
        colorA: '#bd8351',
        colorB: '#ecd4af',
        size: 0.55,
        orbit: 11.5,
        ring: 0,
        description:
          '被风蚀岩层覆盖的沙漠行星，地表呈条纹状。稀薄大气中的尘粒带有明显铁元素吸收线。'
      },
      {
        id: 1703,
        name: 'M102-d 冰质行星',
        kind: 'ice',
        colorA: '#cddfe9',
        colorB: '#7d99ab',
        size: 0.6,
        orbit: 15,
        ring: 0,
        description:
          '远日冰星，表面覆有层状沉积冰。它的轨道可能与另一颗未知天体存在共振。'
      }
    ]
  },

  // ------------------------------------------------------------
  // 18. M77
  // ------------------------------------------------------------
  {
    id: 18,
    name: 'M77',
    catalog: 'M77',
    type: '棒旋星系 SAB(rs)b（塞弗特型）',
    starName: '参考恒星',
    description:
      '距离约4700万光年的棒旋星系，位于鲸鱼座。它拥有极为明亮的活动星系核，属于塞弗特星系，中心黑洞正在吞噬周围的气体。',
    position: [-62, -34, 192],
    visual: {
      shape: 'barred',
      radius: 8,
      inclination: 34,
      positionAngle: -15,
      arms: 2,
      wind: 2.5,
      barLength: 0.18,
      coreColor: '#fff0cf',
      diskColor: '#c8dbf7',
      hiiColor: '#ffa9c5',
      hiiBoost: 1.2
    },
    planets: [
      {
        id: 1801,
        name: 'M77-b 熔岩行星',
        kind: 'lava',
        colorA: '#d4512f',
        colorB: '#220f08',
        size: 0.55,
        orbit: 8.5,
        ring: 0,
        description:
          '一颗因潮汐加热而持续熔融的岩石行星。表面裂谷中可见流动的玄武岩浆，红外亮度异常。'
      },
      {
        id: 1802,
        name: 'M77-c 气态巨行星',
        kind: 'gas',
        colorA: '#c3a47b',
        colorB: '#6f5236',
        size: 1.2,
        orbit: 13,
        ring: 0,
        description:
          '暖巨行星，云带呈铜色。受到活跃星系核的强辐射，其大气层顶部出现稳定的电离层。'
      },
      {
        id: 1803,
        name: 'M77-d 海洋行星',
        kind: 'ocean',
        colorA: '#34758f',
        colorB: '#dceef6',
        size: 0.75,
        orbit: 17.5,
        ring: 0,
        description:
          '位于星系内侧的海洋行星，海水可能因恒星辐射而呈微碱性。云层含硫化物，略带淡黄色。'
      }
    ]
  },

  // ------------------------------------------------------------
  // 19. M64 黑眼星系
  // ------------------------------------------------------------
  {
    id: 19,
    name: 'M64黑眼星系',
    catalog: 'M64',
    type: '旋涡星系 SA(rs)ab',
    starName: '参考恒星',
    description:
      '距离约1700万光年的旋涡星系。内盘气体逆行旋转，较近一侧的尘埃带吸收核心星光，形成著名的黑眼。星系整体呈柔和的银蓝色。',
    position: [76, 26, 92],
    visual: {
      shape: 'spiral',
      radius: 8.5,
      inclination: 20,
      positionAngle: 42,
      arms: 2,
      wind: 2.0,
      flocculent: true,
      coreColor: '#ffe3b4',
      diskColor: '#d2e0f5',
      hiiColor: '#ffb1c9',
      hiiBoost: 0.8,
      dust: {
        type: 'arc',
        strength: 0.9,
        radius: 0.3,
        thickness: 0.09,
        offsetY: 0.16,
        span: 0.8
      }
    },
    planets: [
      {
        id: 1901,
        name: 'M64-b 岩质行星',
        kind: 'rocky',
        colorA: '#8c8275',
        colorB: '#d6c8b8',
        size: 0.5,
        orbit: 9,
        ring: 0,
        description:
          '覆盖黑色页岩的岩质行星，表面反射率极低。极区存在水冰与干冰混合的薄层。'
      },
      {
        id: 1902,
        name: 'M64-c 冰质行星',
        kind: 'ice',
        colorA: '#cfe2ec',
        colorB: '#7f9db0',
        size: 0.6,
        orbit: 12.5,
        ring: 0,
        description:
          '轨道倾角较大的冰质行星，表面冰层呈现淡青色。偶尔出现的极光暗示它拥有磁场。'
      },
      {
        id: 1903,
        name: 'M64-d 气态巨行星',
        kind: 'gas',
        colorA: '#d5b489',
        colorB: '#86603e',
        size: 1.2,
        orbit: 17.5,
        ring: 0,
        description:
          '带有明显纬向风带的巨行星，云带呈蓝灰色。观测到云层中的甲烷耗损，可能与高层光化学有关。'
      }
    ]
  },

  // ------------------------------------------------------------
  // 20. Arp 273 玫瑰星系
  // ------------------------------------------------------------
  {
    id: 20,
    name: 'Arp273玫瑰星系',
    catalog: 'Arp273',
    type: '相互作用星系对 UGC 1810/1813',
    starName: '参考恒星',
    description:
      '位于约3亿光年外的相互作用星系对。潮汐力将旋臂扭曲成玫瑰花瓣，连接两核的潮汐桥清晰可见，是哈勃望远镜的经典影像之一。',
    position: [252, 92, -62],
    visual: {
      shape: 'pair',
      radius: 9.5,
      inclination: 38,
      positionAngle: 30,
      arms: 2,
      wind: 2.8,
      flocculent: true,
      coreColor: '#ffe4c8',
      diskColor: '#ecd9f2',
      hiiColor: '#ffa6bf',
      hiiBoost: 1.8,
      companion: {
        distance: 1.35,
        radius: 0.62,
        angle: -25,
        color: '#ffe2c4',
        shape: 'spiral'
      },
      bridge: true
    },
    planets: [
      {
        id: 2001,
        name: 'Arp273-b 海洋行星',
        kind: 'ocean',
        colorA: '#3a7d99',
        colorB: '#e0f1f7',
        size: 0.75,
        orbit: 9,
        ring: 0,
        description:
          '一颗被温暖海洋覆盖的行星，大气湿度极高。星系并合产生的辐射可能加速了它的大气逃逸。'
      },
      {
        id: 2002,
        name: 'Arp273-c 冰质行星',
        kind: 'ice',
        colorA: '#ccdfe9',
        colorB: '#7e9caf',
        size: 0.6,
        orbit: 13,
        ring: 0,
        description:
          '位于冻结线附近的冰质行星，表面因母星系潮汐扰动而出现裂隙。地下海洋或可保持液态。'
      },
      {
        id: 2003,
        name: 'Arp273-d 气态巨行星',
        kind: 'gas',
        colorA: '#d8b78c',
        colorB: '#8c6443',
        size: 1.15,
        orbit: 17.5,
        ring: 0,
        description:
          '一颗轨道被扰动的巨行星，云层呈玫瑰金色。它的轨道偏心率可能因星系并合而增大。'
      }
    ]
  },

  // ------------------------------------------------------------
  // 21. 触须星系
  // ------------------------------------------------------------
  {
    id: 21,
    name: '触须星系',
    catalog: 'NGC4038/39',
    type: '碰撞星系对',
    starName: '参考恒星',
    description:
      '由NGC 4038与NGC 4039组成的碰撞星系对，距离约4500万光年。两个盘状星系正在并合，抛出的长条潮汐尾状如昆虫触须，碰撞区爆发强烈的恒星形成。',
    position: [142, -72, -242],
    visual: {
      shape: 'collision',
      radius: 10.5,
      inclination: 45,
      positionAngle: 70,
      arms: 3,
      wind: 2.6,
      coreColor: '#ffe1b4',
      diskColor: '#cbdcf6',
      hiiColor: '#ffa2c0',
      hiiBoost: 2.4,
      companion: {
        distance: 0.9,
        radius: 0.8,
        angle: 25,
        color: '#ffe6c2',
        shape: 'spiral'
      },
      tails: true
    },
    planets: [
      {
        id: 2101,
        name: 'NGC4038-b 熔岩行星',
        kind: 'lava',
        colorA: '#d95534',
        colorB: '#241109',
        size: 0.5,
        orbit: 8.5,
        ring: 0,
        description:
          '诞生于星系碰撞激波中的熔岩行星，表面温度极高。密集的尘埃遮蔽使它的观测极其困难。'
      },
      {
        id: 2102,
        name: 'NGC4038-c 岩质行星',
        kind: 'rocky',
        colorA: '#91887c',
        colorB: '#d7cab9',
        size: 0.6,
        orbit: 12,
        ring: 0,
        description:
          '一颗在星暴区诞生的年轻岩质行星，表面仍有大量撞击痕迹。大气成分显示它形成于富金属环境。'
      },
      {
        id: 2103,
        name: 'NGC4038-d 气态巨行星',
        kind: 'gas',
        colorA: '#cbaa80',
        colorB: '#785c3c',
        size: 1.25,
        orbit: 16.5,
        ring: 0,
        description:
          '与恒星距离适中的气态巨行星，云层因强烈辐射呈暗红色。它的轨道仍受双核引力扰动。'
      }
    ]
  },

  // ------------------------------------------------------------
  // 22. 车轮星系
  // ------------------------------------------------------------
  {
    id: 22,
    name: '车轮星系',
    catalog: 'ESO 350-40',
    type: '环状星系',
    starName: '参考恒星',
    description:
      '位于约5亿光年外的环状星系。一个小星系曾垂直贯穿它的盘面，产生的冲击波向外扩散，压出直径约十万光年的恒星形成环，环外仍残留放射状的轮辐结构。',
    position: [-272, -30, -118],
    visual: {
      shape: 'ring',
      radius: 9.5,
      inclination: 28,
      positionAngle: 0,
      ringRadius: 0.78,
      coreColor: '#ffe4b8',
      diskColor: '#bfd6ff',
      hiiColor: '#ffa4c4',
      hiiBoost: 1.8,
      spokes: true
    },
    planets: [
      {
        id: 2201,
        name: 'ESO350-b 冰质行星',
        kind: 'ice',
        colorA: '#c9e0eb',
        colorB: '#7b98ad',
        size: 0.6,
        orbit: 9,
        ring: 0,
        description:
          '一颗安静的冰质行星，表面有长形的滑移冰谷。淡蓝色反照率使其成为环区最容易被观测到的行星。'
      },
      {
        id: 2202,
        name: 'ESO350-c 海洋行星',
        kind: 'ocean',
        colorA: '#337894',
        colorB: '#d9eef7',
        size: 0.8,
        orbit: 13,
        ring: 0,
        description:
          '温和的海洋行星，厚云层呈白色漩涡。若环区辐射环境稳定，这里可能维持长期宜居的条件。'
      },
      {
        id: 2203,
        name: 'ESO350-d 气态巨行星',
        kind: 'gas',
        colorA: '#d4b083',
        colorB: '#88613f',
        size: 1.1,
        orbit: 17,
        ring: 0,
        description:
          '轨道位于外围的气态巨行星，云层呈淡金色。撞击环波可能曾触发其大气中短期的风暴活动。'
      }
    ]
  }
];

// -------------------------------------------------------------
// 写入数据库：使用 UPSERT，重复执行不会产生重复数据
// -------------------------------------------------------------
function seedDatabase(db) {
  const upsertGalaxy = db.prepare(`
    INSERT INTO galaxies (id, name, catalog, type, description, star_name, pos_x, pos_y, pos_z, visual_json)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      name = excluded.name,
      catalog = excluded.catalog,
      type = excluded.type,
      description = excluded.description,
      star_name = excluded.star_name,
      pos_x = excluded.pos_x,
      pos_y = excluded.pos_y,
      pos_z = excluded.pos_z,
      visual_json = excluded.visual_json
  `);

  const upsertPlanet = db.prepare(`
    INSERT INTO planets (id, galaxy_id, name, kind, description, color_a, color_b, size, orbit, ring)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      galaxy_id = excluded.galaxy_id,
      name = excluded.name,
      kind = excluded.kind,
      description = excluded.description,
      color_a = excluded.color_a,
      color_b = excluded.color_b,
      size = excluded.size,
      orbit = excluded.orbit,
      ring = excluded.ring
  `);

  db.exec('BEGIN');
  try {
    for (const galaxy of GALAXIES) {
      const v = galaxy.visual || {};
      upsertGalaxy.run(
        galaxy.id,
        galaxy.name,
        galaxy.catalog,
        galaxy.type,
        galaxy.description,
        galaxy.starName || '参考恒星',
        galaxy.position[0],
        galaxy.position[1],
        galaxy.position[2],
        JSON.stringify(v)
      );
      for (const planet of galaxy.planets) {
        upsertPlanet.run(
          planet.id,
          galaxy.id,
          planet.name,
          planet.kind,
          planet.description,
          planet.colorA,
          planet.colorB,
          planet.size,
          planet.orbit,
          planet.ring ? 1 : 0
        );
      }
    }
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  const planetCount = GALAXIES.reduce((sum, g) => sum + g.planets.length, 0);
  return { galaxyCount: GALAXIES.length, planetCount };
}

// 直接运行 `npm run seed` 时执行同步
if (require.main === module) {
  const { db, dbPath } = require('./db');
  const { galaxyCount, planetCount } = seedDatabase(db);
  console.log(`种子数据已同步：${galaxyCount} 个星系，${planetCount} 颗行星`);
  console.log(`数据库文件：${dbPath}`);
  db.close();
}

module.exports = { GALAXIES, seedDatabase };
