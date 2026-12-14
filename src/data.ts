export type Card = {
  id: string
  name: string
  rarity: string
  type: string
  hp?: number
  set: string
  number: string
  description: string
  image?: string
  imagePath?: string
  rarityCode?: string
}

export const demoCards: Card[] = [
  { id: 'demo-001', name: '皮卡丘', rarity: 'C', type: '雷', hp: 60, set: '朱紫·星光启程', number: '001/078', description: '尾巴尖端储存着电力。开心的时候，脸颊会发出微弱的电光。' },
  { id: 'demo-002', name: '小火龙', rarity: 'C', type: '火', hp: 60, set: '朱紫·星光启程', number: '004/078', description: '尾巴上的火焰代表着它的生命力。火焰越旺盛，精神就越好。' },
  { id: 'demo-003', name: '杰尼龟', rarity: 'C', type: '水', hp: 60, set: '朱紫·星光启程', number: '007/078', description: '遇到危险时会缩进龟壳里。它会从壳上的孔喷出水流。' },
  { id: 'demo-004', name: '妙蛙种子', rarity: 'C', type: '草', hp: 60, set: '朱紫·星光启程', number: '001/078', description: '出生后的一段时间里，会靠背上的种子获取营养。' },
  { id: 'demo-005', name: '伊布', rarity: 'U', type: '无', hp: 70, set: '朱紫·星光启程', number: '021/078', description: '拥有不稳定的遗传基因，能进化成许多不同的样子。' },
  { id: 'demo-006', name: '路卡利欧', rarity: 'U', type: '斗', hp: 120, set: '朱紫·星光启程', number: '034/078', description: '能够读取波导，并通过波导感知周围生物的情绪。' },
  { id: 'demo-007', name: '喷火龙', rarity: 'R', type: '火', hp: 170, set: '朱紫·星光启程', number: '012/078', description: '会喷出连岩石都能熔化的灼热火焰。强敌当前时火焰会变成蓝白色。' },
  { id: 'demo-008', name: '超梦', rarity: 'RR', type: '超', hp: 180, set: '朱紫·星光启程', number: '055/078', description: '为了战斗而被创造出来的宝可梦。它的身体里蕴藏着强大的力量。' },
  { id: 'demo-009', name: '梦幻', rarity: 'SR', type: '超', hp: 60, set: '朱紫·星光启程', number: '071/078', description: '据说拥有所有宝可梦的基因。能自由地隐形，几乎不被人发现。' },
  { id: 'demo-010', name: '皮卡丘 ex', rarity: 'SAR', type: '雷', hp: 200, set: '朱紫·星光启程', number: '078/078', description: '特典艺术卡演示数据。卡面与概率仅用于本地交互原型。' },
]
