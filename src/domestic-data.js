// 全部為暫定試玩值。生活用電與導航電力分開，設備重複安置時全艙共用容量。
export const lifeRules={
  period:30,fatigue:8,stress:5,dirt:6,laundry:5,dirty:30,
  buffer:4,capacity:8,tank:6,climate:24,heatMood:5,showMood:10,
  nap:60,relief:45,treatment:35,comfortMood:5
};
export const ambientTemps={market:26,warehouse:16,twilight:22,outbreak:29,fallout:31,frost:9,flood:21,dunes:36,haven:24};
export const freshCondition=()=>({fatigue:0,stress:0,body:100,clothes:100,ill:false,seconds:0});
export const emptyUtilities=()=>({supply:0,battery:0,tank:0});
export const homeDevices={
  generator:'用木材發電，原有換樓修門和信標供電照常。',
  battery:'把發電機餘電存起來，收起發電機仍能供電。',
  cooler:'從電梯箱注入飲用水，可直接喝或供清洗使用。',
  climate:'本層調至 24°C，回艙後可享受舒適加成。',
  bed:'關門且艙內安全時睡眠。每層一次。',
  sofa:'坐下歇息緩解壓力，不占用放鬆次數。',
  tv:'供電看電影提高心情。原本的免費放鬆仍可在現場使用。',
  microwave:'選一份餐點加熱後吃下，美味加成另加心情。',
  washer:'清洗目前穿著的衣物，恢復衣物清潔度。',
  shower:'洗去身上髒污，恢復身體清潔度。',
  medicine:'藥草治傷與感冒。感染、中毒必須使用解毒劑。',
  fridge:'通電時延長保鮮，異界冰箱免電凍結期限，罐頭基礎回血提高到 50。'
};
export const freshHealth=()=>({awake:0,antidotes:1,infection:null,poison:null,fracture:null});
