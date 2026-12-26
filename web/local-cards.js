'use strict'
// Keep user-supplied sheets separate from the rebuildable reference archive.
const localCards = [
  [150001, "橙色背心", "Tangerine top", "精选造型", "Lookbook", "look-05", "墨镜 阔腿裤 sunglasses wide leg look", "多视角设定", "Multiple views", "写实", "Realistic", "png"],
  [150002, "黑色棒球帽", "Black cap", "精选造型", "Lookbook", "look-04", "抹胸 手袋 strapless bag look", "多视角设定", "Multiple views", "写实", "Realistic", "png"],
  [150003, "黑色短裙", "Black dress", "精选造型", "Lookbook", "look-03", "高马尾 墨镜 ponytail sunglasses look", "多视角设定", "Multiple views", "写实", "Realistic", "png"],
  [150004, "蓝色套装", "Blue set", "精选造型", "Lookbook", "look-02", "短靴 长发 boots long hair look", "多视角设定", "Multiple views", "写实", "Realistic", "png"],
  [150005, "白色短裙", "White skirt", "精选造型", "Lookbook", "look-01", "印花背心 print top look", "多视角设定", "Multiple views", "写实", "Realistic", "png"],
  [150006, "黑色衬衣", "Black blouse", "网红带货", "UGC creators", "ugc-01", "盘发 长裤 bun trousers 绿标 green UGC", "多视角设定", "Multiple views", "写实", "Realistic", "jpg"],
  [150007, "奶油白裙", "Cream dress", "网红带货", "UGC creators", "ugc-02", "半扎发 长卷发 curls 绿标 green UGC", "多视角设定", "Multiple views", "写实", "Realistic", "jpg"],
  [150008, "藏蓝上衣", "Navy top", "网红带货", "UGC creators", "ugc-03", "编发 灰裤 辫子 braid seated 绿标 green UGC", "多视角设定", "Multiple views", "写实", "Realistic", "jpg"],
  [150009, "正红背心", "Red top", "网红带货", "UGC creators", "ugc-04", "金发 黑裤 blonde 绿标 green UGC", "多视角设定", "Multiple views", "写实", "Realistic", "jpg"],
  [150010, "浅蓝短袖", "Sky blue tee", "网红带货", "UGC creators", "ugc-05", "长卷发 灰短裤 curls 绿标 green UGC", "多视角设定", "Multiple views", "写实", "Realistic", "jpg"],
  [150011, "咖色吊带", "Mocha camisole", "网红带货", "UGC creators", "ugc-06", "短裤 长直发 shorts 绿标 green UGC", "多视角设定", "Multiple views", "写实", "Realistic", "jpg"],
  [150012, "粉色背心", "Pink tank", "网红带货", "UGC creators", "ugc-07", "牛仔裤 直发 jeans 绿标 green UGC", "多视角设定", "Multiple views", "写实", "Realistic", "jpg"],
  [150013, "白色连衣裙", "White dress", "网红带货", "UGC creators", "ugc-08", "多姿势 室内 poses indoor 绿标 green UGC", "多视角设定", "Multiple views", "写实", "Realistic", "jpg"],
  [150014, "珊瑚红背心", "Coral tank", "网红带货", "UGC creators", "ugc-09", "运动短裤 长发 sports 绿标 green UGC", "多视角设定", "Multiple views", "写实", "Realistic", "jpg"],
  [150015, "白色抹胸", "White bandeau", "网红带货", "UGC creators", "ugc-10", "牛仔裤 卷发 curls jeans 绿标 green UGC", "多视角设定", "Multiple views", "写实", "Realistic", "jpg"],
  [150016, "蓝灰外套", "Blue-gray jacket", "网红带货", "UGC creators", "ugc-11", "盘发 运动休闲 bun 绿标 green UGC", "多视角设定", "Multiple views", "写实", "Realistic", "jpg"],
  [150017, "灰色长裤", "Gray trousers", "网红带货", "UGC creators", "ugc-12", "金色直发 运动背心 blonde 绿标 green UGC", "多视角设定", "Multiple views", "写实", "Realistic", "jpg"],
  [150018, "白色方领衫", "White square neck", "网红带货", "UGC creators", "ugc-13", "盘发 发夹 bun 绿标 green UGC", "多视角设定", "Multiple views", "写实", "Realistic", "jpg"],
  [150019, "淡紫运动衫", "Lilac jacket", "网红带货", "UGC creators", "ugc-14", "盘发 运动裤 activewear 绿标 green UGC", "多视角设定", "Multiple views", "写实", "Realistic", "jpg"],
  [150020, "深灰围巾", "Charcoal scarf", "网红带货", "UGC creators", "ugc-15", "眼镜 长发 黑色 glasses 绿标 green UGC", "多视角设定", "Multiple views", "写实", "Realistic", "jpg"],
  [150021, "米白针织衫", "Ivory knit", "网红带货", "UGC creators", "ugc-16", "棕发 卡其裤 khaki 绿标 green UGC", "多视角设定", "Multiple views", "写实", "Realistic", "jpg"],
  [150022, "燕麦卫衣", "Oat sweatshirt", "网红带货", "UGC creators", "ugc-17", "丸子头 灰裤 bun 绿标 green UGC", "多视角设定", "Multiple views", "写实", "Realistic", "jpg"],
  [150023, "浅色长袖", "Light long sleeves", "网红带货", "UGC creators", "ugc-18", "金色长卷发 blonde waves 绿标 green UGC", "多视角设定", "Multiple views", "写实", "Realistic", "jpg"],
  [150024, "鼠尾草绿衫", "Sage tee", "网红带货", "UGC creators", "ugc-19", "短发 牛仔裤 bob jeans 绿标 green UGC", "多视角设定", "Multiple views", "写实", "Realistic", "jpg"]
]
referenceSets[0].unshift(...localCards)
