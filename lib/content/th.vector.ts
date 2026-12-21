// Thai copy for the vector topic pack (docs/VECTORS.md). Code and comments are English; only the
// strings are Thai. Every block was drafted by the engine author and waits for Potter and a maths
// teacher to check wording and maths.

const FIGURE_POINTS = ['A', 'B', 'C', 'D', 'M', 'N'] as const;
const FIGURE_SCALES = { '': '', '2': '2', '1/2': '½' } as const;

type FigurePoint = (typeof FIGURE_POINTS)[number];
type FigureScale = keyof typeof FIGURE_SCALES;

/** A named vector of a geometry figure, such as "DC", "2MN" or "1/2BC" (shown as ½BC). */
export type FigureVectorKey = `${FigureScale}${FigurePoint}${FigurePoint}`;

function figureVectorLabels(): Record<FigureVectorKey, string> {
  const labels: Partial<Record<FigureVectorKey, string>> = {};
  for (const [scale, shown] of Object.entries(FIGURE_SCALES) as [FigureScale, string][]) {
    for (const from of FIGURE_POINTS) {
      for (const to of FIGURE_POINTS) labels[`${scale}${from}${to}`] = `${shown}${from}${to}`;
    }
  }
  return labels as Record<FigureVectorKey, string>;
}

export const thVector = {
  // TODO(review): unit titles, in the order of สสวท. คณิตศาสตร์เพิ่มเติม ม.5 เล่ม 1 บทที่ 3.
  units: {
    11: 'เวกเตอร์เชิงเรขาคณิต',
    12: 'เวกเตอร์ในระบบพิกัดฉาก',
    13: 'ขนาดและเวกเตอร์หนึ่งหน่วย',
    14: 'ผลคูณเชิงสเกลาร์',
    15: 'ผลคูณเชิงเวกเตอร์',
  },

  // TODO(review): how a unit is badged on the path.
  unitBadges: {
    11: 'V1',
    12: 'V2',
    13: 'V3',
    14: 'V4',
    15: 'V5',
  },

  // TODO(review): skill names from docs/VECTORS.md §2.
  skills: {
    v_quantity: 'ปริมาณเวกเตอร์ การเท่ากัน นิเสธ',
    v_geom: 'บวก ลบ คูณสเกลาร์ในรูป',
    v_bearing: 'มุมทิศและเวกเตอร์ลัพธ์',
    v_express: 'เขียนเวกเตอร์ในรูป u และ v',
    v_vector_eq: 'สมการเวกเตอร์',
    v_space: 'จุดในระบบพิกัดฉากสามมิติ',
    v_points: 'เวกเตอร์จากจุดสองจุด',
    v_endpoint: 'จุดปลายและจุดแบ่งส่วน',
    v_linear: 'บวก ลบ คูณสเกลาร์ในพิกัด',
    v_solve: 'หา x, y จาก xu + yv',
    v_scaled: 'เวกเตอร์ตามขนาดและทิศที่กำหนด',
    v_dot_props: 'สมบัติของผลคูณเชิงสเกลาร์',
    v_dircos: 'โคไซน์แสดงทิศทางจากจุดสองจุด',
    v_projection: 'ภาพฉายของเวกเตอร์',
    v_cross_use: 'การใช้ผลคูณเชิงเวกเตอร์',
    v_parallel: 'เวกเตอร์ขนานกัน',
    v_magnitude: 'ขนาดของเวกเตอร์',
    v_unit: 'เวกเตอร์หนึ่งหน่วย',
    v_dot: 'ผลคูณเชิงสเกลาร์',
    v_angle: 'มุมระหว่างเวกเตอร์',
    v_perp: 'เวกเตอร์ตั้งฉากกัน',
    v_cross: 'ผลคูณเชิงเวกเตอร์',
    v_area: 'พื้นที่จากผลคูณเชิงเวกเตอร์',
    v_volume: 'ปริมาตรทรงสี่เหลี่ยมด้านขนาน',
  },

  // TODO(review): names from the headings of docs/VECTORS.md §4.
  misconceptionNames: {
    V01_QUANTITY_MIX: 'สับสนปริมาณสเกลาร์กับเวกเตอร์',
    V02_EQUAL_IGNORES_DIRECTION: 'คิดว่ายาวเท่ากันและขนานกันแล้วเท่ากัน ไม่ดูทิศ',
    V03_GEOM_SUB_DIRECTION: 'ลบเวกเตอร์แล้วได้ทิศกลับ',
    V04_GEOM_ADD_JOIN_TIPS: 'บวกเวกเตอร์ด้วยการลากเชื่อมปลาย',
    V05_POINTS_REVERSED: 'หา AB ด้วย A − B',
    V06_SCALAR_PARTIAL: 'คูณสเกลาร์แค่องค์ประกอบแรก',
    V07_COMBO_SIGN: 'ลืมเครื่องหมายลบหน้าสเกลาร์ตัวหลัง',
    V08_PARALLEL_RATIO_FLIP: 'ตั้งอัตราส่วนของเวกเตอร์ขนานกลับด้าน',
    V09_MAG_NO_ROOT: 'ลืมถอดรากที่สอง',
    V10_MAG_SUM_COMPONENTS: 'คิดว่าขนาดคือผลบวกขององค์ประกอบ',
    V11_MAG_ADDITIVE: 'คิดว่า |u + v| = |u| + |v|',
    V12_UNIT_SQUARED: 'หารด้วย |v|² แทน |v|',
    V13_UNIT_DIVIDE_SUM: 'หารด้วยผลบวกขององค์ประกอบ',
    V14_DOT_AS_DET: 'คิดผลคูณเชิงสเกลาร์แบบ det',
    V15_DOT_NO_COS: 'ลืมคูณ cos θ',
    V16_DOT_SIN: 'ใช้ sin θ แทน cos θ',
    V17_ANGLE_ABS: 'ได้มุมแหลมแทนมุมป้าน',
    V18_ANGLE_SQUARED_NORMS: 'หารด้วย |u|²|v|² (ลืมถอดราก)',
    V19_PERP_AS_PARALLEL: 'ใช้เงื่อนไขขนานแทนเงื่อนไขตั้งฉาก',
    V20_CROSS_MIDDLE_SIGN: 'ลืมเครื่องหมายลบขององค์ประกอบกลาง',
    V21_CROSS_ORDER: 'คิดว่า u × v = v × u',
    V22_CROSS_COMPONENTWISE: 'คูณองค์ประกอบตำแหน่งเดียวกัน',
    V23_TRIANGLE_NO_HALF: 'ลืม ½ ตอนหาพื้นที่สามเหลี่ยม',
    V24_AREA_DOT: 'ใช้ผลคูณเชิงสเกลาร์หาพื้นที่',
    V25_VOLUME_SIGNED: 'ตอบปริมาตรติดลบ',
    V26_VOLUME_MAG_PRODUCT: 'คูณขนาดทั้งสามแทน',
    V27_RESULTANT_ADD: 'เอาขนาดของสองเวกเตอร์มาบวกกันตรงๆ',
    V28_BEARING_TURN_AS_INSIDE: 'ใช้มุมระหว่างสองทิศเป็นมุมในสามเหลี่ยม',
    V29_BEARING_OFFSET_ONLY: 'ตอบมุมในสามเหลี่ยมแทนมุมทิศ',
    V30_EXPRESS_REVERSED: 'เขียนเวกเตอร์กลับทิศ จากจุดปลายไปจุดต้น',
    V31_EXPRESS_NO_HALF: 'ใช้ทั้งด้านในที่ที่ต้องเป็นครึ่งด้าน',
    V32_EXPRESS_RATIO_SWAPPED: 'สลับอัตราส่วนของจุดที่แบ่งด้าน',
    V33_EQ_MOVE_SIGN: 'ย้ายข้างแล้วไม่เปลี่ยนเครื่องหมาย',
    V34_EQ_RATIO_FLIP: 'กลับเศษเป็นส่วนตอนหาค่า k',
    V35_SPACE_COMPLEMENT: 'ทำพิกัดเป็นศูนย์ผิดตัว',
    V36_SPACE_SIGNED_DISTANCE: 'ตอบระยะทางเป็นจำนวนลบ',
    V37_ENDPOINT_WRONG_WAY: 'บวกเวกเตอร์ในที่ที่ต้องลบ หรือกลับกัน',
    V38_SECTION_SWAPPED: 'วัดอัตราส่วนจากปลายผิดข้าง',
    V39_SOLVE_TRANSPOSED: 'ตั้งสมการจากเวกเตอร์ทีละตัว แทนทีละองค์ประกอบ',
    V40_NEGATIVE_PARTIAL: 'กลับเครื่องหมายเฉพาะพจน์แรก',
    V41_OPPOSITE_NOT_NEGATED: 'ลืมกลับทิศ เมื่อโจทย์ต้องการทิศตรงข้าม',
    V42_SCALED_NOT_UNIT: 'คูณขนาดเข้ากับเวกเตอร์ที่ยังไม่ได้ทำให้ยาวหนึ่งหน่วย',
    V43_PROJ_DIVIDE_NORM: 'หารด้วยขนาด แทนขนาดกำลังสอง',
    V44_PROJ_WRONG_ONTO: 'ฉายสลับตัว เป็น v บน u',
    V45_FOOT_VECTOR_ONLY: 'ตอบเวกเตอร์ภาพฉาย แทนพิกัดของจุด',
    V46_NORM_SUM_NO_CROSS: 'คิดว่า |u ± v|² เท่ากับ |u|² + |v|²',
    V47_NORM_SUM_SIGN: 'ใช้เครื่องหมายของพจน์ 2u · v ผิด',
    V48_DOT_NO_HALF: 'ลืมหารด้วย 2 ตอนหา u · v',
    V49_ZERO_SUM_SUPPLEMENT: 'ตอบมุมภายในสามเหลี่ยม แทนมุมระหว่างเวกเตอร์',
    V50_DIRCOS_REVERSED: 'ใช้เวกเตอร์ BA แทน AB',
    V51_DIRCOS_NOT_DIVIDED: 'ตอบองค์ประกอบของเวกเตอร์ โดยไม่หารด้วยขนาด',
    V52_DIRCOS_ANGLE_SUM: 'คิดว่ามุมแสดงทิศทางทั้งสามรวมกันได้ 180°',
    V53_BASIS_ORDER: 'สลับลำดับของ i, j, k แล้วไม่เปลี่ยนเครื่องหมาย',
    V54_SIN_AS_COS: 'หา cos θ จากผลคูณเชิงสเกลาร์ แทน sin θ',
    V55_SIN_NO_NORMS: 'ตอบ |u × v| โดยไม่หารด้วย |u||v|',
    // TODO(review) a vector parallel to another may point either way (Potter, 18 Dec 2026).
    V56_PARALLEL_ONE_WAY: 'คิดว่าเวกเตอร์ที่ขนานกันต้องมีทิศเดียวกันเท่านั้น',
  },

  // TODO(review): short names, at most 16 code units so a path note fits one line.
  misconceptionShort: {
    V01_QUANTITY_MIX: 'สับสนสเกลาร์',
    V02_EQUAL_IGNORES_DIRECTION: 'ไม่ดูทิศ',
    V03_GEOM_SUB_DIRECTION: 'ลบแล้วทิศกลับ',
    V04_GEOM_ADD_JOIN_TIPS: 'ลากเชื่อมปลาย',
    V05_POINTS_REVERSED: 'ต้นลบปลาย',
    V06_SCALAR_PARTIAL: 'คูณ k ไม่ครบ',
    V07_COMBO_SIGN: 'ลืมเครื่องหมายลบ',
    V08_PARALLEL_RATIO_FLIP: 'อัตราส่วนกลับ',
    V09_MAG_NO_ROOT: 'ลืมถอดราก',
    V10_MAG_SUM_COMPONENTS: 'บวกองค์ประกอบ',
    V11_MAG_ADDITIVE: 'บวกขนาดตรงๆ',
    V12_UNIT_SQUARED: 'หารด้วย |v|²',
    V13_UNIT_DIVIDE_SUM: 'หารด้วยผลบวก',
    V14_DOT_AS_DET: 'คูณไขว้แบบ det',
    V15_DOT_NO_COS: 'ลืมคูณ cos',
    V16_DOT_SIN: 'ใช้ sin แทน cos',
    V17_ANGLE_ABS: 'ได้มุมแหลม',
    V18_ANGLE_SQUARED_NORMS: 'ลืมถอดรากตัวหาร',
    V19_PERP_AS_PARALLEL: 'ใช้เงื่อนไขขนาน',
    V20_CROSS_MIDDLE_SIGN: 'ลืมลบตัวกลาง',
    V21_CROSS_ORDER: 'คิดว่าสลับได้',
    V22_CROSS_COMPONENTWISE: 'คูณทีละตำแหน่ง',
    V23_TRIANGLE_NO_HALF: 'ลืมคูณครึ่ง',
    V24_AREA_DOT: 'ใช้ดอทหาพื้นที่',
    V25_VOLUME_SIGNED: 'ปริมาตรติดลบ',
    V26_VOLUME_MAG_PRODUCT: 'คูณขนาดสามตัว',
    V27_RESULTANT_ADD: 'บวกขนาดตรงๆ',
    V28_BEARING_TURN_AS_INSIDE: 'ใช้มุมผิดตัว',
    V29_BEARING_OFFSET_ONLY: 'ลืมอิงมุมทิศแรก',
    V30_EXPRESS_REVERSED: 'กลับทิศเวกเตอร์',
    V31_EXPRESS_NO_HALF: 'ลืมครึ่งหนึ่ง',
    V32_EXPRESS_RATIO_SWAPPED: 'สลับอัตราส่วน',
    V33_EQ_MOVE_SIGN: 'ย้ายข้างผิด',
    V34_EQ_RATIO_FLIP: 'กลับเศษส่วน',
    V35_SPACE_COMPLEMENT: 'ศูนย์ผิดพิกัด',
    V36_SPACE_SIGNED_DISTANCE: 'ระยะติดลบ',
    V37_ENDPOINT_WRONG_WAY: 'บวกลบผิดทาง',
    V38_SECTION_SWAPPED: 'วัดจากผิดปลาย',
    V39_SOLVE_TRANSPOSED: 'ตั้งสมการผิดแนว',
    V40_NEGATIVE_PARTIAL: 'กลับไม่ครบพจน์',
    V41_OPPOSITE_NOT_NEGATED: 'ลืมกลับทิศ',
    V42_SCALED_NOT_UNIT: 'ไม่หารด้วยขนาด',
    V43_PROJ_DIVIDE_NORM: 'ลืมยกกำลังสอง',
    V44_PROJ_WRONG_ONTO: 'ฉายสลับตัว',
    V45_FOOT_VECTOR_ONLY: 'ลืมบวกจุดเริ่ม',
    V46_NORM_SUM_NO_CROSS: 'ลืมพจน์กลาง',
    V47_NORM_SUM_SIGN: 'พจน์กลางผิดหมาย',
    V48_DOT_NO_HALF: 'ลืมหารสอง',
    V49_ZERO_SUM_SUPPLEMENT: 'มุมในสามเหลี่ยม',
    V50_DIRCOS_REVERSED: 'ใช้ BA แทน AB',
    V51_DIRCOS_NOT_DIVIDED: 'ยังไม่หารขนาด',
    // A path note never has a digit in it, so 180° is a straight angle here.
    V52_DIRCOS_ANGLE_SUM: 'รวมมุมเป็นมุมตรง',
    V53_BASIS_ORDER: 'ลำดับ i j k ผิด',
    V54_SIN_AS_COS: 'ตอบ cos แทน sin',
    V55_SIN_NO_NORMS: 'ลืมหารขนาด',
    V56_PARALLEL_ONE_WAY: 'ขนานแค่ทิศเดียว',
  },

  // TODO(review): L2 hints, from docs/VECTORS.md §4.
  hints: {
    V01_QUANTITY_MIX: 'ถามตัวเองว่า บอกแค่ขนาดพอไหม หรือต้องบอกทิศด้วย',
    V02_EQUAL_IGNORES_DIRECTION: 'เท่ากันต้องยาวเท่ากัน และชี้ไปทางเดียวกันด้วย',
    V03_GEOM_SUB_DIRECTION: 'u − v คือเวกเตอร์ที่บวกกับ v แล้วได้ u ลูกศรจึงชี้ไปหาตัวตั้ง',
    V04_GEOM_ADD_JOIN_TIPS: 'ย้ายตัวหลังไปต่อหัวตัวแรก (หัวต่อหาง) แล้วลากจากหางแรกไปหัวสุดท้าย',
    V05_POINTS_REVERSED: 'ปลายลบต้น: B − A',
    V06_SCALAR_PARTIAL: 'k ต้องคูณทุกองค์ประกอบ เหมือนคูณสเกลาร์กับเมทริกซ์',
    V07_COMBO_SIGN: 'เขียนพจน์ที่มีเครื่องหมายลบออกมาเป็นเวกเตอร์ก่อน แล้วค่อยบวก',
    V08_PARALLEL_RATIO_FLIP: 'ขนานกันแปลว่า u = kv หา k จากองค์ประกอบที่รู้ทั้งคู่ก่อน',
    V09_MAG_NO_ROOT: 'ยกกำลังสอง บวก แล้วอย่าลืมถอดราก',
    V10_MAG_SUM_COMPONENTS: 'ขนาดคือความยาวเส้นตรงจากหางถึงหัว ใช้พีทาโกรัส',
    V11_MAG_ADDITIVE: 'บวกเวกเตอร์ก่อน แล้วค่อยหาขนาด ทางอ้อมยาวกว่าทางตรงเสมอ',
    V12_UNIT_SQUARED: 'หารด้วยความยาว |v| ไม่ใช่ความยาวยกกำลังสอง แล้วตรวจว่ายาว 1 จริงไหม',
    V13_UNIT_DIVIDE_SUM: 'เวกเตอร์หนึ่งหน่วยยาว 1 จึงต้องหารด้วยขนาด',
    V14_DOT_AS_DET: 'คู่ตำแหน่งเดียวกัน: ตัวแรกคูณตัวแรก ตัวที่สองคูณตัวที่สอง แล้วบวก',
    V15_DOT_NO_COS: 'u · v = |u||v|cos θ',
    V16_DOT_SIN: 'u · v = |u||v|cos θ',
    V17_ANGLE_ABS: 'u · v ติดลบแปลว่ามุมป้าน',
    V18_ANGLE_SQUARED_NORMS: 'ตัวหารคือขนาด (มีราก) ไม่ใช่ขนาดยกกำลังสอง',
    V19_PERP_AS_PARALLEL: 'ตั้งฉากกันแปลว่า u · v = 0',
    V20_CROSS_MIDDLE_SIGN: 'กระจายแถว i, j, k แล้วเครื่องหมายเป็น + − +',
    V21_CROSS_ORDER: 'สลับลำดับแล้วทิศกลับ: v × u = −(u × v)',
    V22_CROSS_COMPONENTWISE: 'u × v ต้องตั้งฉากกับทั้ง u และ v ลองเอาคำตอบดอทกับ u ดู',
    V23_TRIANGLE_NO_HALF: 'สามเหลี่ยมเป็นครึ่งหนึ่งของสี่เหลี่ยมด้านขนาน',
    V24_AREA_DOT: 'พื้นที่ใช้ขนาดของ u × v',
    V25_VOLUME_SIGNED: 'ปริมาตร = |u · (v × w)| ไม่มีทางติดลบ',
    V26_VOLUME_MAG_PRODUCT: 'กล่องเอียงเตี้ยกว่ากล่องตั้งตรง ใช้ u · (v × w)',
    V27_RESULTANT_ADD:
      'ขนาดของเวกเตอร์ลัพธ์คือด้านที่สามของสามเหลี่ยม ซึ่งสั้นกว่าอีกสองด้านรวมกันเสมอ',
    V28_BEARING_TURN_AS_INSIDE: 'มุมในสามเหลี่ยมตรงจุดเลี้ยว คือ 180° ลบมุมระหว่างสองทิศ',
    V29_BEARING_OFFSET_ONLY:
      'มุมทิศวัดจากทิศเหนือ จึงต้องนำมุมที่หาได้ไปบวกกับมุมทิศของช่วงแรกถ้าเลี้ยวตามเข็มนาฬิกา หรือลบถ้าเลี้ยวทวนเข็ม',
    V30_EXPRESS_REVERSED:
      'เวกเตอร์ชี้จากจุดแรกไปจุดหลัง จึงเป็นตำแหน่งของจุดหลังลบตำแหน่งของจุดแรก',
    V31_EXPRESS_NO_HALF:
      'จุดกึ่งกลางอยู่ครึ่งทางของด้าน เวกเตอร์จากปลายด้านไปถึงจุดกึ่งกลางจึงเป็นครึ่งหนึ่งของด้านนั้น',
    V32_EXPRESS_RATIO_SWAPPED:
      'จุดที่แบ่งด้านเป็น m : n ปลายแต่ละข้างได้น้ำหนักเท่ากับจำนวนส่วนของอีกฝั่ง ปลายฝั่ง m จึงได้ n',
    V33_EQ_MOVE_SIGN: 'ย้ายพจน์ข้ามเครื่องหมายเท่ากับ ต้องเปลี่ยนบวกเป็นลบ และลบเป็นบวก',
    V34_EQ_RATIO_FLIP: 'เขียนให้อยู่ในรูปที่โจทย์ถามก่อน แล้วดูว่าต้องหารด้วยสัมประสิทธิ์ของตัวไหน',
    V35_SPACE_COMPLEMENT: 'จุดบนระนาบ XY มี z = 0 ส่วนจุดบนแกน X มี y = 0 และ z = 0',
    V36_SPACE_SIGNED_DISTANCE: 'ระยะทางไม่ติดลบ ใช้ค่าสัมบูรณ์ของพิกัด',
    V37_ENDPOINT_WRONG_WAY: 'เวกเตอร์ AB = B − A ดังนั้น B = A + AB และ A = B − AB',
    V38_SECTION_SWAPPED: 'AP : PB = m : n แปลว่า AP ยาว m ส่วนจากทั้งหมด m + n ส่วน โดยนับจาก A',
    V39_SOLVE_TRANSPOSED: 'สมการแต่ละบรรทัดมาจากองค์ประกอบตำแหน่งเดียวกันของเวกเตอร์ทุกตัว',
    V40_NEGATIVE_PARTIAL: 'เครื่องหมายลบหน้าวงเล็บ ต้องกระจายเข้าไปทุกพจน์',
    V41_OPPOSITE_NOT_NEGATED: 'ทิศตรงข้ามได้จากการคูณเวกเตอร์ด้วยจำนวนลบ',
    V42_SCALED_NOT_UNIT: 'หารด้วยขนาดให้ยาวหนึ่งหน่วยก่อน แล้วจึงคูณด้วยขนาดที่ต้องการ',
    V43_PROJ_DIVIDE_NORM: 'เวกเตอร์ภาพฉายของ u บน v คือ (u · v)/|v|² คูณกับ v',
    V44_PROJ_WRONG_ONTO: 'ภาพฉายของ u บน v ต้องขนานกับ v',
    V45_FOOT_VECTOR_ONLY: 'เวกเตอร์ภาพฉายเริ่มที่จุด B ต้องบวกพิกัดของ B จึงได้จุด H',
    V46_NORM_SUM_NO_CROSS: '|u ± v|² = |u|² ± 2u · v + |v|² มีพจน์ 2u · v อยู่ตรงกลางด้วย',
    V47_NORM_SUM_SIGN: '|u + v|² ใช้ +2u · v ส่วน |u − v|² ใช้ −2u · v',
    V48_DOT_NO_HALF: 'พจน์กลางคือ 2u · v จึงต้องหารด้วย 2',
    V49_ZERO_SUM_SUPPLEMENT:
      'มุมระหว่างเวกเตอร์วัดเมื่อหางชนกัน จึงไม่ใช่มุมภายในของสามเหลี่ยมที่ต่อหัวต่อหาง',
    V50_DIRCOS_REVERSED: 'เวกเตอร์ AB คือ B − A',
    V51_DIRCOS_NOT_DIVIDED: 'โคไซน์แสดงทิศทาง คือองค์ประกอบแต่ละตัวหารด้วยขนาดของเวกเตอร์',
    V52_DIRCOS_ANGLE_SUM: 'มุมแสดงทิศทางไม่ได้รวมกันเป็น 180° ให้ใช้ cos²α + cos²β + cos²γ = 1',
    V53_BASIS_ORDER: 'i × j = k, j × k = i, k × i = j ถ้าสลับลำดับ ผลคูณจะกลับทิศ เช่น j × i = −k',
    V54_SIN_AS_COS: 'sin θ มาจากขนาดของผลคูณเชิงเวกเตอร์: |u × v| = |u||v| sin θ',
    V55_SIN_NO_NORMS: '|u × v| = |u||v| sin θ จึงต้องหารด้วย |u||v|',
    V56_PARALLEL_ONE_WAY:
      'เวกเตอร์ที่ขนานกันมีได้ทั้งทิศเดียวกันและทิศตรงข้าม ดูว่าโจทย์ต้องการตัวไหน',
  },

  // TODO(review): L1 hints, one principle per item form, with no tokens to fill.
  hintL1: {
    quantity_kind: 'ปริมาณเวกเตอร์ต้องบอกทั้งขนาดและทิศทาง',
    figure_equal: 'เวกเตอร์สองตัวเท่ากันเมื่อยาวเท่ากันและชี้ทางเดียวกัน',
    figure_expr: 'ต่อลูกศรแบบหัวต่อหาง แล้วลากจากหางแรกไปหัวสุดท้าย',
    points: 'เวกเตอร์จาก A ไป B คือจุดปลายลบจุดต้น',
    fourth_vertex: 'ด้านตรงข้ามของสี่เหลี่ยมด้านขนานเป็นเวกเตอร์ที่เท่ากัน',
    linear: 'คูณสเกลาร์และบวกลบกันทีละองค์ประกอบ',
    parallel: 'u ขนานกับ v เมื่อ u = kv สำหรับจำนวนจริง k',
    magnitude: 'ขนาดคือรากที่สองของผลบวกกำลังสองขององค์ประกอบ',
    magnitude_combo: 'หาเวกเตอร์ผลลัพธ์ให้เสร็จก่อน แล้วค่อยหาขนาด',
    distance: 'ระยะระหว่างจุดคือขนาดของเวกเตอร์ที่เชื่อมสองจุด',
    unit: 'เวกเตอร์หนึ่งหน่วยได้จากการหารเวกเตอร์ด้วยขนาดของมัน',
    scaled_unit: 'หาเวกเตอร์หนึ่งหน่วยก่อน แล้วคูณด้วยความยาวที่ต้องการ',
    direction_cosines: 'โคไซน์แสดงทิศทางคือองค์ประกอบของเวกเตอร์หนึ่งหน่วย',
    dot: 'ผลคูณเชิงสเกลาร์ได้จากการคูณคู่ตำแหน่งเดียวกันแล้วบวก',
    dot_polar: 'ผลคูณเชิงสเกลาร์คือขนาดคูณขนาดคูณ cos ของมุม',
    cos_angle: 'cos θ คือผลคูณเชิงสเกลาร์หารด้วยผลคูณของขนาด',
    angle: 'หา cos θ ก่อน แล้วอ่านมุมมาตรฐานที่มี cos ค่านั้น',
    perp: 'u ตั้งฉากกับ v เมื่อ u · v = 0',
    perp_property: '(u + v) · (u − v) เท่ากับ |u|² − |v|²',
    cross: 'ผลคูณเชิงเวกเตอร์ได้จากการกระจาย det ตามแถว i, j, k',
    area_parallelogram: 'พื้นที่สี่เหลี่ยมด้านขนานคือขนาดของผลคูณเชิงเวกเตอร์ของด้านประชิด',
    area_triangle: 'พื้นที่สามเหลี่ยมเป็นครึ่งหนึ่งของสี่เหลี่ยมด้านขนาน',
    volume: 'ปริมาตรคือค่าสัมบูรณ์ของ u · (v × w)',
    resultant_perp: 'สองเวกเตอร์ตั้งฉากกัน ขนาดของเวกเตอร์ลัพธ์หาได้จากพีทาโกรัส',
    bearing_walk: 'มุมทิศวัดจากทิศเหนือตามเข็มนาฬิกา วาดสามเหลี่ยมของการเดินทางก่อน',
    express: 'บอกตำแหน่งของจุดต้นและจุดปลายจากมุมเดียวกันในรูป u และ v แล้วเอาปลายลบต้น',
    express_hexagon:
      'ด้านตรงข้ามของหกเหลี่ยมด้านเท่ามุมเท่าขนานกันและยาวเท่ากัน ส่วนเส้นทแยงมุมที่ผ่าน O ยาวเป็นสองเท่าของด้าน',
    express_box:
      'ขอบที่ขนานกันของทรงสี่เหลี่ยมมุมฉากเป็นเวกเตอร์เดียวกัน เดินตามขอบจากจุดต้นไปจุดปลาย',
    eq_ratio: 'ย้ายพจน์ของ u ไว้ข้างหนึ่ง พจน์ของ v ไว้อีกข้าง แล้วหารด้วยสัมประสิทธิ์ของ u',
    eq_coeff: 'u ไม่ขนานกับ v สัมประสิทธิ์ของ u ทั้งสองข้างจึงเท่ากัน และของ v ก็เท่ากัน',
    eq_parallel: 'เวกเตอร์สองตัวขนานกันเมื่อสัมประสิทธิ์ของ u และของ v เป็นอัตราส่วนเดียวกัน',
    space_projection: 'ภาพฉายเก็บพิกัดของระนาบหรือแกนนั้นไว้ พิกัดที่เหลือเป็นศูนย์',
    space_distance: 'ระยะจากจุดถึงระนาบหรือแกน คือระยะจากจุดถึงภาพฉายของมัน',
    endpoint: 'เวกเตอร์ AB เท่ากับจุดสิ้นสุด B ลบจุดเริ่มต้น A',
    point_along: 'AP : PB = m : n แปลว่า AP เป็น m/(m + n) ของ AB แล้วบวกเข้ากับจุด A',
    combo_solve: 'เทียบองค์ประกอบทีละตำแหน่ง จะได้ระบบสมการของตัวไม่ทราบค่า',
    negative_combo: 'นิเสธของเวกเตอร์ยาวเท่าเดิมแต่ชี้ทางตรงข้าม จึงกลับเครื่องหมายทุกพจน์',
    opposite_unit: 'หาเวกเตอร์หนึ่งหน่วยในทิศของ v ก่อน แล้วคูณด้วยขนาดที่ต้องการพร้อมกลับทิศ',
    sized_like: 'ขนาดมาจากเวกเตอร์ตัวหนึ่ง ทิศมาจากอีกตัวหนึ่ง หาแยกกันแล้วค่อยประกอบ',
    projection: 'ภาพฉายของ u บน v ขนานกับ v คือ v คูณด้วย (u · v)/|v|²',
    foot: 'จุด H อยู่บนเส้นตรง BC ให้ฉายเวกเตอร์ BA ลงบน BC',
    norm_sum: '|u ± v|² คือ (u ± v) · (u ± v) ลองกระจายออกมา',
    dot_from_norms: 'กระจาย |u ± v|² ออกมา จะมีพจน์ของ u · v อยู่ข้างใน',
    parallelogram_law: 'กระจาย |u + v|² และ |u − v|² แล้วนำมาบวกกัน',
    zero_sum_angle: 'ย้าย w ไปอีกข้าง แล้วหาขนาดกำลังสองของทั้งสองข้าง',
    dircos_points: 'หาเวกเตอร์ AB และขนาดของมันก่อน',
    dircos_third: 'กำลังสองของโคไซน์แสดงทิศทางทั้งสาม รวมกันได้ 1',
    basis_cross:
      'i × j = k, j × k = i, k × i = j และผลคูณเชิงเวกเตอร์ของเวกเตอร์กับตัวเองเป็นเวกเตอร์ศูนย์',
    sin_from_cross: 'ขนาดของ u × v เท่ากับ |u||v| sin θ',
    perp_both: 'u × v ตั้งฉากกับทั้ง u และ v เสมอ',
  },

  // TODO(review): item prompts, kept short for a 360px screen. The givens show below the prompt.
  prompts: {
    quantity_vector: 'ข้อใดเป็นปริมาณเวกเตอร์',
    quantity_scalar: 'ข้อใดเป็นปริมาณสเกลาร์',
    figure_equal: 'เวกเตอร์ใดเท่ากับ {{v}}',
    figure_negative: 'เวกเตอร์ใดเป็นนิเสธของ {{v}}',
    figure_expr: '{{expr}} เท่ากับเวกเตอร์ใด',
    points_find: 'จงหาเวกเตอร์ AB',
    fourth_vertex: 'จงหาจุด D ที่ทำให้ ABCD เป็นสี่เหลี่ยมด้านขนาน',
    linear_find: 'จงหา {{expr}}',
    parallel_find: 'u ขนานกับ v จงหาค่า {{x}}',
    magnitude_find: 'จงหาขนาดของ v',
    magnitude_combo: 'จงหา |{{expr}}|',
    distance_find: 'จงหาระยะระหว่างจุด A และ B',
    unit_find: 'จงหาเวกเตอร์หนึ่งหน่วยที่มีทิศเดียวกับ v',
    scaled_unit: 'จงหาเวกเตอร์ที่ยาว {{length}} หน่วย และมีทิศเดียวกับ v',
    direction_cosines: 'จงหาโคไซน์แสดงทิศทางของ v',
    dot_find: 'จงหา u · v',
    dot_polar: '|u| = {{u}}, |v| = {{v}} และ u ทำมุม {{theta}}° กับ v จงหา u · v',
    cos_find: 'จงหา cos θ เมื่อ θ เป็นมุมระหว่าง u และ v',
    angle_find: 'จงหามุมระหว่าง u และ v (องศา)',
    perp_find: 'u ตั้งฉากกับ v จงหาค่า k',
    perp_property: 'u + v ตั้งฉากกับ u − v จงหาค่า k ที่เป็นบวก',
    cross_uv: 'จงหา u × v',
    cross_vu: 'จงหา v × u',
    area_parallelogram: 'จงหาพื้นที่สี่เหลี่ยมด้านขนานที่มี u และ v เป็นด้านประชิด',
    area_triangle: 'จงหาพื้นที่สามเหลี่ยม ABC',
    volume_find: 'จงหาปริมาตรทรงสี่เหลี่ยมด้านขนานที่มี u, v, w เป็นด้าน',
    resultant_walk:
      'เดินไปทางทิศ{{first}} {{a}} กม. แล้วเดินต่อไปทางทิศ{{second}} {{b}} กม. อยู่ห่างจากจุดเริ่มต้นกี่กิโลเมตร',
    resultant_boat:
      'เรือแล่นไปทางทิศ{{first}}ด้วยอัตราเร็ว {{a}} กม./ชม. เมื่อเทียบกับน้ำ ส่วนกระแสน้ำไหลไปทางทิศ{{second}}ด้วยอัตราเร็ว {{b}} กม./ชม. เมื่อเทียบกับฝั่ง เรือเคลื่อนที่ด้วยอัตราเร็วเท่าใดเมื่อเทียบกับฝั่ง',
    bearing_distance:
      'มุมทิศวัดจากทิศเหนือตามเข็มนาฬิกา เดินทาง {{a}} กม. ในทิศ {{b1}}° แล้วเดินทางต่ออีก {{b}} กม. ในทิศ {{b2}}° อยู่ห่างจากจุดเริ่มต้นกี่กิโลเมตร',
    bearing_direction:
      'มุมทิศวัดจากทิศเหนือตามเข็มนาฬิกา เดินทาง {{a}} กม. ในทิศ {{b1}}° แล้วเดินทางต่ออีก {{b}} กม. ในทิศ {{b2}}° จุดสุดท้ายอยู่ในทิศกี่องศาจากจุดเริ่มต้น',
    express_parallelogram:
      'ABCD เป็นสี่เหลี่ยมด้านขนาน ให้ u = {{u}} และ v = {{v}} ถ้า {{of}} = xu + yv จงหา x และ y (ตอบ x ช่องบน y ช่องล่าง)',
    express_midpoints:
      'M และ N เป็นจุดกึ่งกลางของ {{mSide}} และ {{nSide}} ให้ u = {{u}} และ v = {{v}} ถ้า {{of}} = xu + yv จงหา x และ y (ตอบ x ช่องบน y ช่องล่าง)',
    express_cut:
      'จุด D อยู่บนด้าน {{side}} โดย {{near}} : {{far}} = {{m}} : {{n}} ให้ u = {{u}} และ v = {{v}} ถ้า {{of}} = xu + yv จงหา x และ y (ตอบ x ช่องบน y ช่องล่าง)',
    express_hexagon:
      'ABCDEF เป็นรูปหกเหลี่ยมด้านเท่ามุมเท่า มี O เป็นจุดศูนย์กลาง ให้ u = {{u}} และ v = {{v}} ถ้า {{of}} = xu + yv จงหา x และ y (ตอบ x ช่องบน y ช่องล่าง)',
    express_box:
      'ABCDEFGH เป็นทรงสี่เหลี่ยมมุมฉาก ให้ u = {{u}}, v = {{v}} และ w = {{w}} ถ้า {{of}} = xu + yv + zw จงหา x, y และ z (ตอบเรียงจากบนลงล่าง)',
    eq_ratio: 'v ไม่ใช่เวกเตอร์ศูนย์ ถ้า {{left}} = {{right}} แล้ว u = kv จงหาค่า k',
    eq_coeff: 'u ไม่ขนานกับ v ถ้า {{left}} = {{right}} จงหา x และ y (ตอบ x ช่องบน y ช่องล่าง)',
    eq_parallel: 'u ไม่ขนานกับ v ถ้า {{first}} ขนานกับ {{second}} จงหาค่า k',
    space_projection_plane: 'จงหาภาพฉายของจุด P บนระนาบ {{where}}',
    space_projection_axis: 'จงหาภาพฉายของจุด P บนแกน {{where}}',
    space_distance_plane: 'จุด P อยู่ห่างจากระนาบ {{where}} กี่หน่วย',
    space_distance_axis: 'จุด P อยู่ห่างจากแกน {{where}} กี่หน่วย',
    space_distance_origin: 'จุด P อยู่ห่างจากจุดกำเนิดกี่หน่วย',
    endpoint_end: 'เวกเตอร์ AB มีจุดเริ่มต้นที่ A จงหาจุดสิ้นสุด B',
    endpoint_start: 'เวกเตอร์ AB มีจุดสิ้นสุดที่ B จงหาจุดเริ่มต้น A',
    point_along: 'จุด P อยู่บนส่วนของเส้นตรง AB โดย AP : PB = {{m}} : {{n}} จงหาจุด P',
    combo_solve_two: 'ถ้า xu + yv = a จงหา x และ y (ตอบ x ช่องบน y ช่องล่าง)',
    combo_solve_three: 'ถ้า xu + yv + zw = a จงหา x, y และ z (ตอบเรียงจากบนลงล่าง)',
    negative_combo: 'จงหานิเสธของ {{expr}}',
    opposite_unit: 'จงหาเวกเตอร์ที่ยาว {{length}} หน่วย และมีทิศตรงข้ามกับ v',
    sized_like_same: 'จงหาเวกเตอร์ที่มีขนาดเท่ากับขนาดของ {{size}} และมีทิศเดียวกับ {{like}}',
    sized_like_opposite: 'จงหาเวกเตอร์ที่มีขนาดเท่ากับขนาดของ {{size}} และมีทิศตรงข้ามกับ {{like}}',
    // TODO(review) a vector parallel to another, which points either way (Potter, 18 Dec 2026).
    sized_like_parallel:
      'จงหาเวกเตอร์ที่มีขนาดเท่ากับขนาดของ {{size}} และขนานกับ {{like}} โดยองค์ประกอบแรกเป็นจำนวนบวก',
    projection: 'จงหาเวกเตอร์ภาพฉายของ u บน v',
    foot: 'H เป็นจุดบนเส้นตรง BC ที่ทำให้ AH ตั้งฉากกับ BC จงหาจุด H',
    norm_sum: 'กำหนด |u| = {{a}}, |v| = {{b}} และ u · v = {{dot}} จงหา |{{target}}|',
    dot_from_norms: 'กำหนด |u| = {{a}}, |v| = {{b}} และ |{{known}}| = {{value}} จงหา u · v',
    parallelogram_law:
      'กำหนด |u| = {{a}}, |v| = {{b}} และ |{{known}}| = {{value}} จงหา |{{target}}|',
    zero_sum_angle:
      'กำหนด u + v + w = 0 โดย |u| = {{a}}, |v| = {{b}} และ |w| = {{c}} จงหามุมระหว่าง u กับ v',
    dircos_points: 'จงหาโคไซน์แสดงทิศทางของเวกเตอร์ AB',
    dircos_third_acute:
      'เวกเตอร์ v ทำมุม {{alpha}}° กับทิศบวกของแกน X และ {{beta}}° กับทิศบวกของแกน Y จงหามุมที่ v ทำกับทิศบวกของแกน Z เมื่อมุมนั้นเป็นมุมแหลม',
    dircos_third_obtuse:
      'เวกเตอร์ v ทำมุม {{alpha}}° กับทิศบวกของแกน X และ {{beta}}° กับทิศบวกของแกน Y จงหามุมที่ v ทำกับทิศบวกของแกน Z เมื่อมุมนั้นเป็นมุมป้าน',
    basis_cross: 'จงหา {{left}} × {{right}} (ตอบองค์ประกอบ i, j, k เรียงจากบนลงล่าง)',
    sin_from_cross: 'θ เป็นมุมระหว่าง u กับ v จงหา sin θ',
    perp_both_unit: 'จงหาเวกเตอร์หนึ่งหน่วยที่ตั้งฉากกับทั้ง u และ v โดยองค์ประกอบแรกเป็นจำนวนบวก',
    perp_both:
      'จงหาเวกเตอร์ที่ยาว {{length}} หน่วยและตั้งฉากกับทั้ง u และ v โดยองค์ประกอบแรกเป็นจำนวนบวก',
  },

  // TODO(review): choice labels. Figure vectors are point names; the UI draws the arrow over them.
  choices: {
    q_velocity: 'ความเร็ว',
    q_speed: 'อัตราเร็ว',
    q_displacement: 'การกระจัด',
    q_distance: 'ระยะทาง',
    q_weight: 'น้ำหนัก',
    q_mass: 'มวล',
    q_force: 'แรง',
    q_acceleration: 'ความเร่ง',
    q_momentum: 'โมเมนตัม',
    q_temperature: 'อุณหภูมิ',
    q_time: 'เวลา',
    q_volume: 'ปริมาตร',
    q_energy: 'พลังงาน',
    q_area: 'พื้นที่',
    ...figureVectorLabels(),
  },

  // TODO(review)
  guide: {
    vector: 'ปริมาณนี้ต้องระบุทิศด้วย จึงเป็นเวกเตอร์', // TODO(review)
    scalar: 'ปริมาณนี้บอกแค่ขนาดก็พอ จึงเป็นสเกลาร์', // TODO(review)
    length: 'ลูกศรนี้ยาวไม่ตรงกับที่ต้องการ ลองเทียบตัวคูณกับความยาวด้าน', // TODO(review)
    direction: 'ยาวเท่ากันแต่ชี้คนละทิศ ลองเช็กจุดต้นและจุดปลาย', // TODO(review)
  },
  // TODO(review)
  perpendicularResultant: {
    points: [
      'นำหางของเวกเตอร์ที่สองไปต่อกับปลายของเวกเตอร์แรก โดยคงขนาดและทิศเดิม', // TODO(review)
      'ถ้าทั้งสองทิศตั้งฉากกัน ขนาดของเวกเตอร์ลัพธ์คือความยาวด้านตรงข้ามมุมฉาก', // TODO(review)
    ],
    formula: 'u\\perp v\\Rightarrow\\|u+v\\|=\\sqrt{\\|u\\|^2+\\|v\\|^2}',
  },
  // TODO(review) Interactive head-to-tail construction.
  sumLab: {
    title: 'ลองต่อเวกเตอร์', // TODO(review)
    instructions: [
      'ลากจุดปลายของ u แล้วดูพิกัดที่เปลี่ยนไป', // TODO(review)
      'ต่อหาง v ที่ปลาย u แล้วลองลากปลาย v', // TODO(review)
      'ผลบวกชี้จากจุดเริ่มต้นไปยังปลายสุด ลองขยับลูกศรทั้งสองดู', // TODO(review)
    ],
    next: ['ต่อด้วย v', 'ดูผลบวก', 'เริ่มใหม่'], // TODO(review)
    zero: 'กลับมาที่จุดเริ่มต้น ผลบวกเป็นเวกเตอร์ศูนย์', // TODO(review)
    move: 'เลื่อนปลายเวกเตอร์', // TODO(review)
    directions: ['ซ้าย', 'ขึ้น', 'ลง', 'ขวา'], // TODO(review)
  },
  // TODO(review) Lesson points and method summaries.
  lessons: {
    v_bearing: {
      levels: [
        'ใช้มุมทิศหาระยะตรง', // TODO(review)
        'หามุมทิศถึงปลายทาง', // TODO(review)
      ],
      points: [
        'เปลี่ยนทิศแล้ว ระยะที่เดินกับระยะตรงถึงปลายทางอาจต่างกัน', // TODO(review)
        'มุม C ที่จุดเลี้ยววัดระหว่างทางย้อนกลับไปจุดเริ่มกับทางไปจุดปลาย', // TODO(review)
      ],
      formula: 'd^2=a^2+b^2-2ab\\cos C',
    },
    v_express: {
      levels: [
        'เพิ่มจุดกึ่งกลางหรือรูปหกเหลี่ยม', // TODO(review)
        'แบ่งด้านตามอัตราส่วน', // TODO(review)
      ],
      points: [
        'เลือกมุมเดียวเป็นจุดอ้างอิง แล้วเขียนทางไปแต่ละจุดด้วยลูกศรที่รู้', // TODO(review)
        'ย้อนจากจุดต้นไปมุมเดิม แล้วไปจุดปลาย จึงต้องลบตำแหน่งต้น', // TODO(review)
      ],
      formula: '\\overrightarrow{AB}=\\overrightarrow{OB}-\\overrightarrow{OA}',
    },
    v_vector_eq: {
      levels: [
        'เทียบตัวคูณของแต่ละทิศ', // TODO(review)
        'ใช้เงื่อนไขขนานหาอัตราส่วน', // TODO(review)
      ],
      points: [
        'เมื่อ u และ v ไม่เป็นเวกเตอร์ศูนย์และไม่ขนานกัน การขยับตามทิศหนึ่งชดเชยอีกทิศไม่ได้', // TODO(review)
        'เมื่อผลรวมเท่ากัน ส่วนที่ไปตามแต่ละทิศจึงต้องเท่ากัน', // TODO(review)
      ],
      formula:
        '\\begin{gathered}u,v\\ne0,\\quad u\\nparallel v\\\\au+bv=cu+dv\\\\\\Rightarrow a=c,\\ b=d\\end{gathered}',
    },
    v_space: {
      levels: [
        'หาระยะจากจุดด้วยพิกัด', // TODO(review)
      ],
      points: [
        'การฉายตั้งฉากเหมือนทิ้งเงาตรงลงบนพื้น', // TODO(review)
        'พิกัดตามพื้นคงเดิม ส่วนความสูงคือระยะถึงพื้น', // TODO(review)
      ],
      formula: '\\begin{gathered}\\mathrm{proj}_{xy}(x,y,z)=(x,y,0)\\\\d_{xy}=|z|\\end{gathered}',
    },
    v_endpoint: {
      levels: [
        'เพิ่มพิกัดตามแกนตั้ง', // TODO(review)
        'หาจุดแบ่งตามอัตราส่วน', // TODO(review)
      ],
      points: [
        'เวกเตอร์บอกว่าพิกัดเปลี่ยนจากจุดต้นเท่าไร', // TODO(review)
        'ถ้ารู้ปลาย ให้เดินย้อนการเปลี่ยนแปลงนั้น', // TODO(review)
      ],
      formula: 'B=A+\\overrightarrow{AB},\\quad A=B-\\overrightarrow{AB}',
    },
    v_solve: {
      levels: [
        'คำตอบอาจเป็นเศษส่วน', // TODO(review)
        'แก้ระบบสามตัวแปร', // TODO(review)
      ],
      points: [
        'มองสมการเวกเตอร์แยกตามแกน แต่ละแกนให้เงื่อนไขของตัวเอง', // TODO(review)
        'ใช้ทุกเงื่อนไขพร้อมกัน เพราะตัวแปรชุดเดียวต้องทำให้ทุกแกนตรงกัน', // TODO(review)
      ],
      formula: 'a u+b v=w\\Rightarrow a u_i+b v_i=w_i',
    },
    v_scaled: {
      levels: [
        'ปรับความยาวแล้วกลับทิศ', // TODO(review)
        'แยกเวกเตอร์ที่บอกขนาดกับทิศ', // TODO(review)
      ],
      points: [
        'ตัดความยาวเดิมออกก่อน จะเหลือทิศให้ใช้', // TODO(review)
        'คูณขนาดที่ต้องการ ถ้าต้องหันกลับให้เปลี่ยนเครื่องหมายด้วย', // TODO(review)
      ],
      formula:
        '\\begin{gathered}\\hat v=\\frac{v}{\\|v\\|},\\quad v\\ne0\\\\w=\\pm L\\hat v,\\quad L\\ge0\\end{gathered}',
    },
    v_dot_props: {
      levels: [
        'ใช้ขนาดย้อนหาค่าดอท', // TODO(review)
        'เชื่อมขนาดผลบวกกับผลต่าง', // TODO(review)
      ],
      points: [
        'ดอทกระจายเข้าผลบวกได้เหมือนการคูณ', // TODO(review)
        'ดอทกับตัวเองคือขนาดกำลังสอง จึงเปลี่ยนเรื่องความยาวเป็นสมการได้', // TODO(review)
      ],
      formula:
        '\\begin{gathered}\\|u\\pm v\\|^2=\\|u\\|^2+\\|v\\|^2\\\\{}\\pm 2(u\\cdot v)\\end{gathered}',
    },
    v_dircos: {
      levels: [
        'ความยาวมีรากที่สอง', // TODO(review)
        'ใช้มุมที่รู้หามุมกับแกนที่เหลือ', // TODO(review)
      ],
      points: [
        'โคไซน์ของมุมกับแกนบอกว่าส่วนตามแกนนั้นยาวเท่าไรต่อความยาวทั้งหมด', // TODO(review)
        'ดูเครื่องหมายจากทิศที่ชี้เทียบกับแกนบวก', // TODO(review)
      ],
      formula:
        '\\begin{gathered}\\cos\\alpha_i=\\frac{v_i}{\\|v\\|},\\quad v\\ne0\\\\\\sum_i\\cos^2\\alpha_i=1\\end{gathered}',
    },
    v_projection: {
      levels: [
        'ฉายเวกเตอร์ในสามมิติ', // TODO(review)
        'หาจุดเท้าฉากบนเส้นตรง', // TODO(review)
      ],
      points: [
        'ภาพฉายคือส่วนของลูกศรที่ทอดตามแนวรับ', // TODO(review)
        'ส่วนที่เหลือตั้งฉากกับแนวรับ ดอทกันจึงเป็นศูนย์', // TODO(review)
      ],
      formula: '\\mathrm{proj}_v u=\\frac{u\\cdot v}{v\\cdot v}v,\\quad v\\ne0',
    },
    v_cross_use: {
      levels: [
        'ใช้ขนาดครอสหาค่าไซน์', // TODO(review)
        'สร้างเวกเตอร์ตั้งฉากตามขนาด', // TODO(review)
      ],
      points: [
        'ครอสให้ทิศตั้งฉากกับระนาบของลูกศรทั้งคู่', // TODO(review)
        'ขนาดของครอสวัดพื้นที่ จึงใช้ย้อนหาค่าไซน์ของมุมได้', // TODO(review)
      ],
      formula:
        '\\begin{gathered}\\sin\\theta=\\frac{\\|u\\times v\\|}{\\|u\\|\\|v\\|},\\quad u,v\\ne0\\\\n=\\frac{u\\times v}{\\|u\\times v\\|},\\quad u\\times v\\ne0\\end{gathered}',
    },
    v_quantity: {
      levels: [
        'เทียบความยาวและทิศในรูป', // TODO(review)
        'เทียบเวกเตอร์ที่ยืดหรือหด', // TODO(review)
      ],
      points: [
        'ลองถามว่าถ้ากลับทิศแล้วปริมาณเดิมเปลี่ยนไหม', // TODO(review)
        'เวกเตอร์ที่ไม่เป็นศูนย์จะเท่ากันเมื่อยาวเท่ากันและชี้ทิศเดียวกัน แม้เริ่มคนละจุด', // TODO(review)
      ],
      formula: '\\overrightarrow{AB}=-\\overrightarrow{BA},\\quad |AB|=|BA|',
    },
    v_geom: {
      levels: [
        'รวมลูกศรในสี่เหลี่ยมด้านขนาน', // TODO(review)
        'เพิ่มจุดกึ่งกลางและตัวคูณ', // TODO(review)
      ],
      points: [
        'เลื่อนลูกศรได้ถ้าทิศและความยาวยังเหมือนเดิม', // TODO(review)
        'เอาหางต่อหัว ผลรวมบอกทางตรงจากต้นทางถึงปลายทาง', // TODO(review)
      ],
      formula: '\\overrightarrow{AB}+\\overrightarrow{BC}=\\overrightarrow{AC}',
    },
    v_points: {
      levels: [
        'เพิ่มแกนและพิกัดติดลบ', // TODO(review)
        'หาจุดยอดที่หายไป', // TODO(review)
      ],
      points: [
        'จากต้นไปปลาย ดูว่าแต่ละพิกัดเพิ่มหรือลดเท่าไร', // TODO(review)
        'ลบย้อนลำดับจะได้ลูกศรชี้กลับทาง', // TODO(review)
      ],
      formula: '\\overrightarrow{AB}=(x_B-x_A,y_B-y_A)',
    },
    v_linear: {
      levels: [
        'รวมพจน์ในสามมิติ', // TODO(review)
        'อ่านตัวคูณของเวกเตอร์ฐาน', // TODO(review)
      ],
      points: [
        'แต่ละแกนบอกการเคลื่อนที่คนละทิศ จึงรวมเฉพาะแกนเดียวกัน', // TODO(review)
        'ตัวคูณยืดทั้งลูกศร ทุกแกนต้องถูกคูณด้วย', // TODO(review)
      ],
      formula: '(a u+b v)_i=a u_i+b v_i',
    },
    v_parallel: {
      levels: [
        'เทียบอัตราส่วนในสามมิติ', // TODO(review)
        'เพิ่มตัวไม่ทราบค่าอีกตัว', // TODO(review)
      ],
      points: [
        'ลูกศรขนานเกิดจากการยืดหรือหดทั้งเส้นด้วยอัตราเดียว', // TODO(review)
        'อัตราติดลบแปลว่าสวนทาง แต่ยังขนานกัน', // TODO(review)
      ],
      formula:
        '\\begin{gathered}u=kv,\\quad v\\ne0,\\ k\\ne0\\\\\\Rightarrow u_i=kv_i\\end{gathered}',
    },
    v_magnitude: {
      levels: [
        'หาขนาดในสามมิติ', // TODO(review)
        'หาเวกเตอร์ก่อนวัดความยาว', // TODO(review)
      ],
      points: [
        'องค์ประกอบตามแกนตั้งฉากกันเหมือนด้านประกอบมุมฉาก', // TODO(review)
        'พีทาโกรัสให้ความยาวกำลังสอง จึงต้องถอดราก', // TODO(review)
      ],
      formula: '\\|v\\|=\\sqrt{\\sum_i v_i^2}',
    },
    v_unit: {
      levels: [
        'ปรับความยาวในสามมิติ', // TODO(review)
        'เพิ่มรากและขนาดที่กำหนด', // TODO(review)
      ],
      points: [
        'อยากเก็บทิศเดิม ต้องปรับทุกแกนด้วยอัตราบวกเดียวกัน', // TODO(review)
        'หารด้วยความยาวเดิมแล้วความยาวใหม่จะเป็นหนึ่ง', // TODO(review)
      ],
      formula: '\\hat v=\\frac{v}{\\|v\\|},\\quad v\\ne 0',
    },
    v_dot: {
      levels: [
        'จับคู่คูณในสามมิติ', // TODO(review)
        'ใช้ขนาดกับมุมแทนพิกัด', // TODO(review)
      ],
      points: [
        'ดอทวัดว่าสองเวกเตอร์ไปทางเดียวกันแค่ไหน', // TODO(review)
        'คู่แกนเดียวกันจึงคูณกัน แล้วรวมเป็นจำนวนเดียว', // TODO(review)
      ],
      formula:
        '\\begin{gathered}u\\cdot v=\\sum_i u_i v_i\\\\=\\|u\\|\\|v\\|\\cos\\theta\\quad(u,v\\ne0)\\end{gathered}',
    },
    v_angle: {
      levels: [
        'หามุมเป็นองศา', // TODO(review)
        'เพิ่มมุมป้านที่ดอทติดลบ', // TODO(review)
      ],
      points: [
        'ดอทขึ้นกับทั้งความยาวและมุม หารความยาวทั้งคู่ออกจะเหลือผลจากมุม', // TODO(review)
        'ถ้าดอทติดลบ มุมระหว่างลูกศรจะเกินมุมฉาก', // TODO(review)
      ],
      formula: '\\cos\\theta=\\frac{u\\cdot v}{\\|u\\|\\|v\\|},\\quad u,v\\ne0',
    },
    v_perp: {
      levels: [
        'ตั้งสมการในสามมิติ', // TODO(review)
        'ใช้ผลต่างของขนาดกำลังสอง', // TODO(review)
      ],
      points: [
        'ลูกศรตั้งฉากไม่มีส่วนที่ทอดไปตามแนวของอีกลูกศร', // TODO(review)
        'ดอทจึงเป็นศูนย์ ใช้เงื่อนไขนี้หาค่าที่หายไป', // TODO(review)
      ],
      formula: 'u\\perp v\\Rightarrow\\sum_i u_i v_i=0',
    },
    v_cross: {
      levels: [
        'เพิ่มพจน์ที่มีเครื่องหมายลบ', // TODO(review)
        'ตรวจทิศและลำดับการครอส', // TODO(review)
      ],
      points: [
        'ครอสชี้ตั้งฉากกับลูกศรทั้งคู่ ทิศขึ้นกับลำดับตามกฎมือขวา', // TODO(review)
        'วนแกนตามลำดับ หาผลต่างของผลคูณไขว้ทีละแกน', // TODO(review)
      ],
      formula:
        '\\begin{gathered}(u\\times v)_x=u_yv_z-u_zv_y\\\\(u\\times v)_y=u_zv_x-u_xv_z\\\\(u\\times v)_z=u_xv_y-u_yv_x\\end{gathered}',
    },
    v_area: {
      levels: [
        'หาพื้นที่สามเหลี่ยมจากจุดยอด', // TODO(review)
        'หาพื้นที่บนระนาบพิกัด', // TODO(review)
      ],
      points: [
        'ครอสของด้านประชิดมีขนาดเท่าฐานคูณสูง', // TODO(review)
        'เส้นทแยงมุมแบ่งสี่เหลี่ยมด้านขนานเป็นสามเหลี่ยมพื้นที่เท่ากัน', // TODO(review)
      ],
      formula:
        '\\begin{gathered}A_{\\mathrm{par}}=\\|u\\times v\\|\\\\A_\\triangle=\\frac12 A_{\\mathrm{par}}\\end{gathered}',
    },
    v_volume: {
      levels: [
        'ระวังดอทแล้วได้ค่าติดลบ', // TODO(review)
      ],
      points: [
        'ครอสของฐานให้ทั้งขนาดพื้นที่และแนวตั้งฉาก', // TODO(review)
        'ดอทกับด้านที่เหลือจึงได้ฐานคูณสูงแบบมีเครื่องหมาย', // TODO(review)
      ],
      formula: 'V=|u\\cdot(v\\times w)|',
    },
  },
  // TODO(review)
  why: {
    quantity_rule: 'ทิศที่เปลี่ยนต้องทำให้ปริมาณนั้นเปลี่ยนด้วย', // TODO(review)
    quantity_answer: 'ลองกลับทิศแล้วดูว่าข้อมูลเดิมยังพอไหม', // TODO(review)
    figure_length: 'ขนาดเท่ากันอย่างเดียวยังบอกทิศไม่ได้', // TODO(review)
    figure_equal_result: 'เลื่อนทับกันได้โดยไม่ต้องหมุน', // TODO(review)
    figure_negative_result: 'กลับหัวลูกศรแล้วจึงเลื่อนทับกันได้', // TODO(review)
    geom_reverse: 'เดินย้อนทางเดิมจึงหักระยะเดิมออก', // TODO(review)
    geom_half: 'จุดกึ่งกลางแบ่งทางเป็นส่วนเท่ากัน', // TODO(review)
    geom_translate: 'การเลื่อนขนานไม่เปลี่ยนการกระจัด', // TODO(review)
    geom_chain: 'จุดต่อเป็นทั้งปลายและต้นจึงหักล้างกัน', // TODO(review)
    geom_same: 'ดูทั้งระยะและทิศจากต้นถึงปลาย', // TODO(review)
    points_component: 'ผลต่างบอกว่าขยับไปเท่าไรในแกนนี้', // TODO(review)
    points_result: 'ลำดับพิกัดต้องตรงกับลำดับแกน', // TODO(review)
    vertex_rule: 'ด้านตรงข้ามขนานกันและยาวเท่ากัน', // TODO(review)
    vertex_bc: 'ต้องรู้การเลื่อนตามด้านที่ขนานกันก่อน', // TODO(review)
    vertex_component: 'เลื่อนจุดต้นตามลูกศรของด้านตรงข้าม', // TODO(review)
    vertex_result: 'เช็กว่าด้านตรงข้ามยังชี้ทางเดียวกัน', // TODO(review)
    linear_read: 'สัมประสิทธิ์บอกระยะตามแต่ละแกน', // TODO(review)
    linear_scale: 'ยืดทั้งลูกศรต้องยืดทุกแกนพร้อมกัน', // TODO(review)
    linear_component: 'แต่ละแกนนับการขยับแยกกัน', // TODO(review)
    linear_result: 'เรียงผลตามแกนเดิมเพื่อรักษาทิศ', // TODO(review)
    parallel_k: 'ขนานกันจึงใช้อัตราขยายเดียวกันได้', // TODO(review)
    parallel_solve: 'อัตราขยายต้องใช้ได้กับทุกแกน', // TODO(review)
    magnitude_vector: 'ขนาดผลรวมขึ้นกับทิศของแต่ละพจน์', // TODO(review)
    magnitude_square: 'แต่ละแกนตั้งฉากกันจึงใช้พีทาโกรัสได้', // TODO(review)
    magnitude_root: 'ความยาวไม่ติดลบจึงเลือกรากที่ไม่ติดลบ', // TODO(review)
    unit_norm: 'ต้องรู้ความยาวเดิมก่อนย่อให้ยาวหนึ่งหน่วย', // TODO(review)
    unit_component: 'หารทุกแกนเท่ากันจึงรักษาทิศเดิม', // TODO(review)
    unit_result: 'ลองตรวจว่าผลรวมกำลังสองเป็นหนึ่ง', // TODO(review)
    scaled_result: 'ขนาดใหม่เกิดจากการยืดลูกศรหน่วย', // TODO(review)
    dircos_result: 'ส่วนตามแกนต่อความยาวคือโคไซน์ของมุม', // TODO(review)
    dot_pairs: 'แกนต่างกันตั้งฉาก ดอทกันแล้วไม่เหลือพจน์', // TODO(review)
    dot_cos: 'โคไซน์บอกส่วนที่ทอดไปตามอีกทิศ', // TODO(review)
    dot_polar: 'ดอทคือความยาวคูณส่วนฉายของอีกด้าน', // TODO(review)
    angle_dot: 'ดอทเก็บทั้งข้อมูลมุมและความยาว', // TODO(review)
    angle_norms: 'ต้องแยกผลของความยาวออกจากมุม', // TODO(review)
    cos_result: 'หารขนาดทั้งคู่แล้วเหลือผลจากมุม', // TODO(review)
    angle_result: 'มุมระหว่างเวกเตอร์อยู่ในช่วงครึ่งรอบ', // TODO(review)
    perp_dot: 'ไม่มีส่วนฉายตามแนวของอีกเวกเตอร์', // TODO(review)
    perp_solve: 'ค่าที่ได้ต้องทำให้พจน์ทั้งหมดหักล้างกัน', // TODO(review)
    perp_property_rule: 'พจน์ดอทไขว้มีเครื่องหมายตรงข้าม', // TODO(review)
    perp_property_norms: 'ใช้กำลังสองเพื่อเปรียบเทียบโดยไม่ต้องถอดราก', // TODO(review)
    perp_property_solve: 'เงื่อนไขของโจทย์ช่วยตัดรากที่ไม่ต้องการ', // TODO(review)
    cross_i: 'ส่วนตามแกนนี้มาจากระนาบของอีกสองแกน', // TODO(review)
    cross_j: 'ลำดับแกนกลางกลับทิศจากลำดับวน', // TODO(review)
    cross_k: 'ลำดับการคูณกำหนดทิศของแกนสุดท้าย', // TODO(review)
    cross_check: 'เวกเตอร์ตั้งฉากไม่มีส่วนฉายตามแนวเดิม', // TODO(review)
    cross_result: 'เรียงค่าตามแกนโดยไม่สลับลำดับตัวตั้ง', // TODO(review)
    area_sides: 'ต้องให้ด้านประชิดเริ่มที่จุดเดียวกัน', // TODO(review)
    area_cross: 'ครอสรวมความยาวฐานกับความสูงตั้งฉาก', // TODO(review)
    area_norm: 'พื้นที่ไม่ขึ้นกับทิศที่ครอสชี้', // TODO(review)
    area_half: 'เส้นทแยงแบ่งพื้นที่เป็นส่วนเท่ากัน', // TODO(review)
    volume_cross: 'ต้องรู้ทั้งพื้นที่ฐานและทิศตั้งฉากกับฐาน', // TODO(review)
    volume_dot: 'ส่วนตามแนวตั้งฉากคือความสูงของทรง', // TODO(review)
    volume_abs: 'สลับทิศแล้วปริมาตรจริงยังเท่าเดิม', // TODO(review)
    journey_right_angle: 'เวกเตอร์ทั้งสองเป็นด้านประกอบมุมฉาก', // TODO(review)
    journey_root: 'ขนาดของเวกเตอร์ไม่ติดลบ จึงใช้รากที่สองที่ไม่ติดลบ', // TODO(review)
    bearing_turn: 'ทิศทั้งคู่วัดจากแนวเหนือเดียวกัน', // TODO(review)
    bearing_inside: 'ด้านที่ย้อนหาจุดเริ่มชี้สวนทางเดินเดิม', // TODO(review)
    bearing_cosine: 'รู้ด้านประกบและมุมจึงหาด้านตรงข้ามได้', // TODO(review)
    bearing_offset: 'ต้องรู้ว่าทางตรงเบนจากช่วงแรกแค่ไหน', // TODO(review)
    bearing_result: 'ทิศตามเข็มทำให้ค่ามุมทิศเพิ่มขึ้น', // TODO(review)
    express_position: 'จุดอ้างอิงร่วมทำให้เทียบตำแหน่งกันได้', // TODO(review)
    express_subtract: 'การลบตัดส่วนที่เริ่มจากมุมเดียวกันออก', // TODO(review)
    express_back: 'ย้อนเส้นเดิม ขนาดคงเดิมแต่ทิศสลับ', // TODO(review)
    express_result: 'รวมระยะได้เฉพาะพจน์ที่ใช้ฐานเดียวกัน', // TODO(review)
    hexagon_position: 'ความสมมาตรช่วยแทนด้านอื่นด้วยทิศที่รู้', // TODO(review)
    box_walk: 'เส้นทางต่างกันแต่ปลายทางเดียวกันได้', // TODO(review)
    box_edges: 'เลื่อนขอบขนานมาทับกันแล้วเทียบทิศ', // TODO(review)
    box_result: 'จุดต่อระหว่างทางหักล้างกันหมด', // TODO(review)
    eq_collect: 'จัดกลุ่มแล้วจะเห็นตัวคูณของแต่ละทิศ', // TODO(review)
    eq_divide: 'หารทั้งสองข้างด้วยค่าเดียวกันเพื่อแยกตัวแปร', // TODO(review)
    eq_compare: 'ทิศอิสระชดเชยกันไม่ได้', // TODO(review)
    eq_each: 'แต่ละทิศจึงมีเงื่อนไขของตัวเอง', // TODO(review)
    eq_parallel_ratio: 'ขนานกันต้องยืดทุกส่วนด้วยอัตราเดียวกัน', // TODO(review)
    eq_parallel_solve: 'กำจัดตัวส่วนโดยคงความเท่ากันไว้', // TODO(review)
    space_zero: 'ภาพฉายไม่มีส่วนที่ตั้งฉากกับแนวรับ', // TODO(review)
    space_point: 'การฉายไม่เลื่อนจุดไปตามแนวรับ', // TODO(review)
    space_origin: 'จุดกำเนิดไม่มีระยะเยื้องในแกนใด', // TODO(review)
    space_foot: 'ทางสั้นสุดต้องตั้งฉากกับแนวรับ', // TODO(review)
    space_gap: 'ส่วนที่หายไปตอนฉายคือระยะที่หา', // TODO(review)
    endpoint_end: 'การกระจัดพาจุดเริ่มไปจุดสิ้นสุด', // TODO(review)
    endpoint_start: 'ย้อนการกระจัดแล้วจะกลับถึงต้นทาง', // TODO(review)
    endpoint_result: 'แต่ละพิกัดเปลี่ยนเฉพาะตามแกนนั้น', // TODO(review)
    along_vector: 'ใช้เส้นเต็มเป็นฐานก่อนแบ่งระยะ', // TODO(review)
    along_fraction: 'ส่วนแบ่งต้องเทียบกับจำนวนส่วนทั้งหมด', // TODO(review)
    along_point: 'เวกเตอร์บอกการเลื่อนจากจุดอ้างอิง', // TODO(review)
    solve_system: 'เวกเตอร์เท่ากันทุกแกนต้องตรงกัน', // TODO(review)
    solve_det: 'ค่าที่ไม่เป็นศูนย์บอกว่าแยกหาตัวแปรได้', // TODO(review)
    solve_cramer: 'แทนหลักของตัวแปรเพื่อแยกผลของตัวนั้น', // TODO(review)
    negative_distribute: 'ย้อนทั้งเส้นทางจึงต้องย้อนทุกช่วง', // TODO(review)
    negative_result: 'รวมเฉพาะส่วนที่อยู่ในแกนเดียวกัน', // TODO(review)
    opposite_unit: 'แยกทิศออกจากความยาวเดิม', // TODO(review)
    opposite_result: 'เครื่องหมายลบกลับทิศโดยไม่เปลี่ยนขนาด', // TODO(review)
    sized_size: 'ขนาดที่ต้องการอาจมาจากคนละเวกเตอร์กับทิศ', // TODO(review)
    sized_direction: 'รู้ความยาวเดิมจึงปรับแค่ขนาดได้', // TODO(review)
    sized_result: 'ยืดจากความยาวหนึ่งหน่วยตามอัตราที่ต้องการ', // TODO(review)
    sized_parallel: 'เงื่อนไขเครื่องหมายแยกสองทิศที่ขนานกัน', // TODO(review)
    proj_dot: 'ดอทตัดส่วนที่ตั้งฉากกับแนวรับออก', // TODO(review)
    proj_normsq: 'ดอทแนวรับกับตัวเองใช้ปรับสเกล', // TODO(review)
    proj_result: 'ต้องคูณกลับด้วยแนวรับจึงได้เวกเตอร์', // TODO(review)
    foot_vectors: 'เริ่มที่จุดเดียวกันเพื่อวัดตามแนวเดียวกัน', // TODO(review)
    foot_along: 'เส้นจากจุดไปหาเท้าฉากต้องตั้งฉากกับฐาน', // TODO(review)
    foot_point: 'ภาพฉายบอกระยะเลื่อน ไม่ใช่ตำแหน่ง', // TODO(review)
    norm_expand: 'ขนาดกำลังสองคือดอทกับตัวเอง', // TODO(review)
    dot_isolate: 'พจน์ไขว้ที่เท่ากันปรากฏซ้ำ', // TODO(review)
    law_add: 'การบวกตัดพจน์ที่ไม่รู้และมีเครื่องหมายสวนกัน', // TODO(review)
    law_solve: 'เหลือขนาดเดียวที่ยังไม่รู้', // TODO(review)
    zero_move: 'กลับทิศแล้วความยาวยังเท่าเดิม', // TODO(review)
    zero_dot: 'พจน์ไขว้เชื่อมดอทกับขนาดที่รู้', // TODO(review)
    dircos_norm: 'ต้องหารส่วนตามแกนด้วยความยาวทั้งเส้น', // TODO(review)
    dircos_identity: 'เวกเตอร์หน่วยมีขนาดกำลังสองเท่ากับหนึ่ง', // TODO(review)
    dircos_solve: 'เหลือเพียงส่วนตามแกนที่ยังไม่รู้', // TODO(review)
    dircos_pick: 'ยกกำลังสองทำให้เครื่องหมายเดิมหายไป', // TODO(review)
    basis_distribute: 'ครอสกระจายได้แต่ต้องรักษาลำดับ', // TODO(review)
    basis_cycle: 'สลับแกนแล้วทิศของครอสกลับด้าน', // TODO(review)
    basis_result: 'พจน์ตามแกนเดียวกันรวมกันได้', // TODO(review)
    sin_cross: 'ขนาดครอสมีตัวประกอบเป็นไซน์ของมุม', // TODO(review)
    sin_norms: 'ความยาวใช้แยกผลจากขนาดของลูกศร', // TODO(review)
    sin_ratio: 'หารขนาดทั้งคู่ออกเพื่อเหลือเฉพาะไซน์', // TODO(review)
    perp_cross: 'ครอสให้แนวตั้งฉากกับระนาบ', // TODO(review)
    perp_norm: 'ต้องรู้ความยาวก่อนปรับเป็นหน่วย', // TODO(review)
    perp_unit: 'หารด้วยจำนวนบวกจึงไม่กลับทิศ', // TODO(review)
    perp_sign: 'แนวตั้งฉากชี้ได้สองทางจึงต้องใช้เงื่อนไขเพิ่ม', // TODO(review)
  },
  // TODO(review)
  worked: {
    quantity_rule: 'ปริมาณเวกเตอร์ต้องบอกทั้งขนาดและทิศทาง',
    quantity_answer: 'ข้อนี้จึงเป็นคำตอบ',
    figure_length: 'ยาวเท่ากันและขนานกัน',
    figure_equal_result: 'ชี้ไปทางเดียวกันด้วย จึงเท่ากัน',
    figure_negative_result: 'ชี้ไปทางตรงข้าม จึงเป็นนิเสธ',
    geom_reverse: 'ลบเวกเตอร์คือบวกเวกเตอร์ที่กลับทิศ',
    geom_half: 'ครึ่งหนึ่งของเวกเตอร์ไปถึงจุดกึ่งกลาง',
    geom_translate: 'เลื่อนเวกเตอร์ไปต่อหัว โดยยาวและทิศเท่าเดิม',
    geom_chain: 'หัวต่อหาง: ลากจากหางแรกไปหัวสุดท้าย',
    geom_same: 'เป็นเวกเตอร์เดียวกับตัวเลือกนี้',
    points_component: 'องค์ประกอบที่ {{i}}: ปลายลบต้น',
    points_result: 'ได้เวกเตอร์ AB',
    vertex_rule: 'ABCD เป็นสี่เหลี่ยมด้านขนาน จึงได้ AD = BC',
    vertex_bc: 'หา BC จาก C − B',
    vertex_component: 'องค์ประกอบที่ {{i}} ของ D: A บวก BC',
    vertex_result: 'D = A + BC',
    linear_read: 'เขียน ai + bj + ck เป็น (a, b, c)',
    linear_scale: 'คูณ {{k}} เข้าทุกองค์ประกอบของ {{name}}',
    linear_component: 'รวมองค์ประกอบที่ {{i}}',
    linear_result: 'ครบทุกองค์ประกอบแล้ว',
    parallel_k: 'ขนานกัน จึงมี k ที่ u = kv หา k จากคู่ที่รู้ทั้งสองตัว',
    parallel_solve: 'ใช้ k เดิมกับองค์ประกอบที่มี {{x}}',
    magnitude_vector: 'หาเวกเตอร์ให้เสร็จก่อน',
    magnitude_square: 'ยกกำลังสองทุกองค์ประกอบแล้วบวก',
    magnitude_root: 'ถอดรากที่สอง แล้วทำให้อยู่ในรูปอย่างง่าย',
    unit_norm: 'หาขนาดของ v ก่อน',
    unit_component: 'หารองค์ประกอบที่ {{i}} ด้วย |v|',
    unit_result: 'ได้เวกเตอร์หนึ่งหน่วย',
    scaled_result: 'คูณเวกเตอร์หนึ่งหน่วยด้วย {{length}}',
    dircos_result: 'โคไซน์แสดงทิศทางคือองค์ประกอบของเวกเตอร์หนึ่งหน่วย',
    dot_pairs: 'คูณคู่ตำแหน่งเดียวกัน แล้วบวก',
    dot_cos: 'ค่า cos ของมุมนี้',
    dot_polar: 'u · v = |u||v|cos θ',
    angle_dot: 'หา u · v',
    angle_norms: 'หาขนาดของ u และ v',
    cos_result: 'cos θ คือ u · v หารด้วย |u||v|',
    angle_result: 'อ่านมุมมาตรฐานจาก cos θ',
    perp_dot: 'ตั้งฉากกัน จึงได้ u · v = 0',
    perp_solve: 'แก้สมการหา k',
    perp_property_rule: '(u + v) · (u − v) = |u|² − |v|² = 0 จึงได้ |u| = |v|',
    perp_property_norms: 'หา |u|² และ |v|²',
    perp_property_solve: 'แก้สมการ แล้วเลือก k ที่เป็นบวก',
    cross_i: 'องค์ประกอบ i: ปิดหลัก i แล้วคูณไขว้',
    cross_j: 'องค์ประกอบ j: ปิดหลัก j คูณไขว้ แล้วกลับเครื่องหมาย',
    cross_k: 'องค์ประกอบ k: ปิดหลัก k แล้วคูณไขว้',
    cross_check: 'ตรวจ: ดอทกับเวกเตอร์ทั้งสองต้องได้ 0',
    cross_result: 'ได้ผลคูณเชิงเวกเตอร์',
    area_sides: 'หาเวกเตอร์ด้าน AB และ AC',
    area_cross: 'หาผลคูณเชิงเวกเตอร์ของด้านประชิด',
    area_norm: 'พื้นที่สี่เหลี่ยมด้านขนานคือขนาดของผลคูณนี้',
    area_half: 'สามเหลี่ยมเป็นครึ่งหนึ่งของสี่เหลี่ยมด้านขนาน',
    volume_cross: 'หา v × w',
    volume_dot: 'ดอทกับ u',
    volume_abs: 'ปริมาตรคือค่าสัมบูรณ์',
    journey_right_angle: 'สองเวกเตอร์ตั้งฉากกัน จึงใช้พีทาโกรัส',
    journey_root: 'ถอดรากที่สอง ได้ขนาดของเวกเตอร์ลัพธ์',
    bearing_turn: 'มุมทิศวัดจากทิศเหนือตามเข็มนาฬิกา หามุมระหว่างสองทิศ',
    bearing_inside: 'มุมในสามเหลี่ยมตรงจุดเลี้ยว คือ 180° ลบมุมระหว่างสองทิศ',
    bearing_cosine: 'กฎของโคไซน์: d² = a² + b² − 2ab cos C',
    bearing_offset: 'หามุมที่จุดเริ่มต้นด้วยกฎของโคไซน์',
    bearing_result: 'เลี้ยวตามเข็มนาฬิกาให้บวกมุมนี้กับมุมทิศแรก เลี้ยวทวนเข็มให้ลบ',
    express_position: 'บอกตำแหน่งของจุดจากมุมที่ u และ v เริ่มต้น',
    express_subtract: 'เวกเตอร์ระหว่างสองจุด คือตำแหน่งของจุดปลายลบตำแหน่งของจุดต้น',
    express_back: 'เวกเตอร์ที่ชี้กลับทาง เป็นนิเสธของตัวเดิม',
    express_result: 'แทนด้วย u และ v แล้วรวมพจน์ที่เหมือนกัน',
    hexagon_position:
      'ด้านตรงข้ามขนานกันและยาวเท่ากัน เส้นทแยงมุมที่ผ่าน O ยาวสองเท่าของด้าน บอกตำแหน่งของจุดจากจุดต้นของ u',
    box_walk: 'เดินตามขอบของกล่องจากจุดต้นไปจุดปลาย',
    box_edges: 'ขอบที่ขนานกันเป็นเวกเตอร์เดียวกัน แต่ละช่วงจึงเป็น u, v หรือ w หรือนิเสธของมัน',
    box_result: 'รวมทุกช่วงเข้าด้วยกัน',
    eq_collect: 'ย้ายพจน์ของ u ไว้ข้างหนึ่ง และพจน์ของ v ไว้อีกข้าง',
    eq_divide: 'หารด้วยสัมประสิทธิ์ของ u ได้ค่า k',
    eq_compare: 'u ไม่ขนานกับ v จึงเทียบสัมประสิทธิ์ทีละตัว',
    eq_each: 'แก้สมการทีละตัว',
    eq_parallel_ratio: 'ขนานกัน สัมประสิทธิ์จึงเป็นอัตราส่วนเดียวกัน',
    eq_parallel_solve: 'คูณไขว้ แล้วแก้หา k',
    space_zero: 'พิกัดที่ไม่ใช่ของแกนหรือระนาบนั้น เปลี่ยนเป็นศูนย์',
    space_point: 'พิกัดของแกนหรือระนาบนั้นคงเดิม ได้ภาพฉายของ P',
    space_origin: 'ระยะจากจุดกำเนิด คือขนาดของเวกเตอร์ตำแหน่งของ P',
    space_foot: 'หาภาพฉายของ P ก่อน',
    space_gap: 'ระยะที่ต้องการ คือระยะจาก P ถึงภาพฉาย',
    endpoint_end: 'จุดสิ้นสุด คือจุดเริ่มต้นบวกเวกเตอร์',
    endpoint_start: 'จุดเริ่มต้น คือจุดสิ้นสุดลบเวกเตอร์',
    endpoint_result: 'บวกลบทีละองค์ประกอบ',
    along_vector: 'หาเวกเตอร์ AB ก่อน',
    along_fraction: 'AP : PB = m : n จึงได้ AP เป็น m/(m + n) ของ AB',
    along_point: 'บวกเข้ากับจุด A ได้จุด P',
    solve_system: 'เทียบทีละองค์ประกอบ ได้ระบบสมการ',
    solve_det: 'หาดีเทอร์มิแนนต์ของสัมประสิทธิ์',
    solve_cramer: 'ใช้กฎของคราเมอร์หาทีละตัว',
    negative_distribute: 'นิเสธของผลบวก กลับเครื่องหมายของทุกพจน์',
    negative_result: 'แทน u และ v แล้วรวมทีละองค์ประกอบ',
    opposite_unit: 'หารด้วยขนาด ได้เวกเตอร์หนึ่งหน่วยในทิศของ v',
    opposite_result: 'ทิศตรงข้าม จึงคูณด้วยขนาดที่ต้องการพร้อมเครื่องหมายลบ',
    sized_size: 'หาขนาดที่โจทย์ต้องการก่อน',
    sized_direction: 'หาเวกเตอร์ที่บอกทิศทาง และขนาดของมัน',
    sized_result: 'ทำให้ยาวหนึ่งหน่วย แล้วคูณด้วยขนาดที่ต้องการ',
    // TODO(review) the last step of a parallel item (Potter, 18 Dec 2026).
    sized_parallel: 'ขนานได้ทั้งทิศเดียวกันและทิศตรงข้าม เลือกตัวที่องค์ประกอบแรกเป็นบวก',
    proj_dot: 'หาผลคูณเชิงสเกลาร์ของเวกเตอร์ทั้งสอง',
    proj_normsq: 'หาขนาดกำลังสองของ v ซึ่งเป็นเวกเตอร์ที่รับภาพฉาย',
    proj_result: 'ภาพฉายคืออัตราส่วนนี้ คูณกับ v',
    foot_vectors: 'หาเวกเตอร์ BA และ BC',
    foot_along: 'ฉาย BA ลงบน BC ได้เวกเตอร์ BH',
    foot_point: 'บวกเข้ากับจุด B ได้จุด H',
    norm_expand: 'กระจายขนาดกำลังสองด้วยผลคูณเชิงสเกลาร์',
    dot_isolate: 'ย้ายข้าง แล้วหารด้วย 2 ได้ u · v',
    law_add: 'บวกสองสูตรเข้าด้วยกัน พจน์ของ u · v หักล้างกัน',
    law_solve: 'แทนค่าที่รู้ แล้วหาขนาดกำลังสองที่เหลือ',
    zero_move: 'ย้าย w ไปอีกข้าง แล้วเทียบขนาดกำลังสอง',
    zero_dot: 'กระจาย |u + v|² แล้วหา u · v',
    dircos_norm: 'หาขนาดของเวกเตอร์ AB',
    dircos_identity: 'กำลังสองของโคไซน์แสดงทิศทางทั้งสาม รวมกันได้ 1',
    dircos_solve: 'แทนค่า cos ของมุมที่รู้',
    dircos_pick: 'มุมแหลม cos เป็นบวก มุมป้าน cos เป็นลบ แล้วอ่านมุมมาตรฐาน',
    basis_distribute: 'กระจายผลคูณเข้าไปทีละพจน์',
    basis_cycle: 'ตามลำดับ i, j, k ได้บวก ย้อนลำดับได้ลบ',
    basis_result: 'รวมพจน์ ได้ผลคูณเชิงเวกเตอร์',
    sin_cross: 'หา u × v',
    sin_norms: 'หาขนาดของ u × v, u และ v',
    sin_ratio: 'sin θ คือ |u × v| หารด้วย |u||v|',
    perp_cross: 'u × v ตั้งฉากกับทั้ง u และ v',
    perp_norm: 'หาขนาดของ u × v',
    perp_unit: 'หารด้วยขนาด ได้เวกเตอร์หนึ่งหน่วย',
    perp_sign: 'เลือกทิศที่องค์ประกอบแรกเป็นบวก แล้วคูณด้วยขนาดที่ต้องการ',
  },

  // TODO(review): the lessons header and the topic tab.
  topic: {
    title: 'เวกเตอร์',
    note: 'คณิตศาสตร์เพิ่มเติม ม.5',
  },

  // The feedback card. `misconception` joins a name and its L2 hint, which hold no number from the item,
  // so the card can never give the answer away. TODO(review)
  feedback: {
    misconception: 'คำตอบนี้เหมือน{{name}} {{hint}}',
    slip: 'ผิดแค่องค์ประกอบที่ {{i}}',
    simplified: 'ทำให้อยู่ในรูปอย่างง่ายได้เป็น {{value}}',
  },

  // TODO(review): words around the answer box of a number item.
  answer: {
    angle: 'θ =',
    degrees: 'องศา',
    unknown: '{{x}} =',
    bearing: 'มุมทิศ',
    km: 'กม.',
    kmh: 'กม./ชม.',
  },

  // TODO(review): the four compass points, as a journey item names them after "ทิศ".
  compass: {
    N: 'เหนือ',
    E: 'ตะวันออก',
    S: 'ใต้',
    W: 'ตะวันตก',
  },

  // Captions of the vector clips (docs/VECTORS.md §5), at most two lines at 360px. What is said over
  // them is th.voice, takes v_*. [r:…] is drawn yellow, [c:…] blue and [w:…] warning.
  // TODO(review): wording and maths of every caption.
  scenes: {
    sort: {
      vectorWord: 'เวกเตอร์',
      scalarWord: 'สเกลาร์',
      size: 'ขนาด',
      direction: 'ทิศทาง',
      or: 'หรือ',
      compare: 'คุณเลือก{{mine}}\nแต่{{mine}}เป็นปริมาณ{{kind}}',
      intro_cards: 'ปริมาณในชีวิตจริงมีหลายแบบ',
      cards: 'ปริมาณเหล่านี้ อันไหนต้องบอกทิศ?',
      ask: 'บอกแค่ขนาดก็พอ\nหรือต้องบอกทิศด้วย?',
      sort: '[r:สเกลาร์] บอกแค่ขนาด\n[c:เวกเตอร์] มีทั้งขนาดและทิศทาง',
      pair: '{{vector}}มีทิศ\nแต่{{scalar}}ไม่มี',
      arrow: 'เวกเตอร์เขียนเป็นลูกศร\nยาวเท่าขนาด ชี้ไปตามทิศ',
      equal: 'ยาวเท่ากัน ชี้ทางเดียวกัน\nจึงเท่ากัน: u = v',
      opposite: 'ยาวเท่ากัน แต่ชี้ทางตรงข้าม\nคือนิเสธ −u',
      try_vector: 'ตาคุณ ข้อใดเป็นปริมาณเวกเตอร์',
      try_scalar: 'ตาคุณ ข้อใดเป็นปริมาณสเกลาร์',
      hint: 'ตัวที่ต้องบอกทิศด้วย คือเวกเตอร์',
      end: 'เวกเตอร์มีทั้งขนาดและทิศทาง',
    },
    arrow: {
      compare_equal: 'คุณตอบ {{mine}} ยาวเท่า {{asked}} ก็จริง\nแต่ชี้ไปคนละทาง',
      compare_negative: 'คุณตอบ {{mine}} ซึ่งชี้ทางเดียวกับ {{asked}}\nแต่นิเสธต้องชี้ทางตรงข้าม',
      compare_sub: 'คุณตอบ {{mine}} ซึ่งชี้กลับทาง',
      compare_join: 'คุณตอบ {{mine}}: เชื่อมปลายลูกศรสองตัว\nแต่การบวกต้องต่อหัวต่อหาง',
      asked: 'นี่คือ [r:{{asked}}]\nชื่อบอกทาง: หางก่อน หัวทีหลัง',
      slide: 'เลื่อน [r:{{asked}}] โดยไม่หมุน\nขนาดและทิศเหมือนเดิม',
      flip: 'กลับหัวลูกศร ได้ −{{asked}}',
      result_equal: 'ทับกันพอดี\n{{lhs}} = {{answer}}',
      terms: 'วาดลูกศรของแต่ละพจน์\nใน {{asked}}',
      negate: 'ลบ {{name}} คือบวก {{flipped}}\nซึ่งชี้ทางตรงข้าม',
      chain: 'หัวต่อหาง: เลื่อนตัวหลัง\nมาต่อที่หัวของตัวแรก',
      check_sub: 'ตรวจ: [c:{{v}}] + {{answer}} = [r:{{u}}]\nผลลบจึงชี้ไปหาตัวตั้ง',
      result: 'ลากจากหางแรกไปหัวสุดท้าย\n{{asked}} = {{answer}}',
      result_sub: 'ลากจากหัว [c:{{v}}] ไปหัว [r:{{u}}]\n{{asked}} = {{answer}}',
      try_equal: 'ตาคุณ ข้อใดเท่ากับ {{asked}}',
      try_negative: 'ตาคุณ ข้อใดเป็นนิเสธของ {{asked}}',
      try_sum: 'ตาคุณ {{asked}} เท่ากับข้อใด',
      hint_equal: 'ต้องยาวเท่ากัน และชี้ไปทางเดียวกัน',
      hint_negative: 'นิเสธยาวเท่ากัน แต่ชี้ทางตรงข้าม',
      hint_sum: 'ต่อหัวต่อหาง แล้วดูว่าไปจบที่จุดไหน',
      end_equal: 'เท่ากัน: ยาวเท่ากัน และชี้ทางเดียวกัน',
      end_negative: 'นิเสธ: ยาวเท่ากัน แต่ชี้ทางตรงข้าม',
      end_sum: 'หัวต่อหาง\nแล้วลากจากหางแรกไปหัวสุดท้าย',
      end_sub: '{{asked}} = {{answer}}\nผลลบชี้ไปหาตัวตั้งเสมอ',
    },
    comp: {
      compare_points: 'คุณตอบ {{mine}} คือคิด A − B\nแต่ AB ต้องเป็นปลายลบต้น',
      compare_scale: 'คุณตอบ {{mine}}\nสเกลาร์คูณแค่องค์ประกอบแรก',
      compare_combo: 'คุณตอบ {{mine}}\nเหมือนคิด {{expr}} เป็น {{plus}}',
      axes: 'แกน x, y, z ตั้งฉากกันทุกคู่\nจุดบอกด้วยพิกัด (x, y, z)',
      setup_points: 'AB = B − A\nจุดปลายลบจุดต้น',
      setup_linear: 'หา {{expr}}\nคูณสเกลาร์ก่อน แล้วบวกทีละองค์ประกอบ',
      read: 'เขียน ai + bj + ck เป็น (a, b, c) ก่อน',
      comp: 'องค์ประกอบที่ {{i}}: {{line}}',
      scale: '[r:{{term}}]: คูณ {{k}} เข้าทุกองค์ประกอบ',
      sum: 'บวกองค์ประกอบที่อยู่ตำแหน่งเดียวกัน',
      done_points: 'AB = {{right}}',
      done: '{{expr}} = {{right}}',
      try_points: 'ตาคุณ AB ต้องคิดแบบไหน',
      try_scale: 'ตาคุณ สเกลาร์ต้องคูณองค์ประกอบไหน',
      try_combo: 'ตาคุณ {{term}} เขียนเป็นเวกเตอร์แบบไหน',
      hint_points: 'ปลายลบต้น: B − A',
      hint_scale: 'สเกลาร์ต้องคูณทุกองค์ประกอบ',
      hint_combo: 'เครื่องหมายลบต้องคูณเข้าไปด้วย',
      every: 'ทุกองค์ประกอบ',
      firstOnly: 'แค่องค์ประกอบแรก',
    },
    par: {
      compare: 'คุณตอบ {{x}} = {{mine}}\nอัตราส่วนกลับด้าน',
      setup: 'u ขนานกับ v\nแปลว่า u = kv',
      stretch: 'คูณ k แล้วลูกศรยืดหรือหด\nทิศเดิม',
      stretch_back: 'คูณ k แล้วลูกศรยืดหรือหด\nk ติดลบ ลูกศรจึงกลับทิศ',
      find_k: 'หา k จากคู่ที่รู้ทั้งสองตัว\n{{line}}',
      try: 'ตาคุณ {{x}} เท่ากับข้อใด',
      solve_times: 'ใช้ k เดิม\n{{line}}',
      solve_divide: 'ใช้ k เดิม ตัวไม่รู้อยู่ใน v จึงหาร\n{{line}}',
      end: 'ขนานกัน: u = kv',
      hint: 'ใช้ k เดิม แล้วดูว่าต้องคูณหรือหาร',
    },
    mag: {
      compare_root: 'คุณตอบ {{mine}}\nแต่ยังไม่ได้ถอดรากที่สอง',
      compare_walk: 'คุณตอบ {{mine}}: เดินตามแกน\nแต่ขนาดคือเส้นตรง',
      compare_add: 'คุณตอบ {{mine}}: บวกขนาดตรงๆ\nแต่ |u + v| ≠ |u| + |v|',
      points: 'หาเวกเตอร์ก่อน\n{{line}}',
      chain: 'ต่อ [r:u] กับ [c:v] แบบหัวต่อหาง',
      intro_box: 'ในสามมิติ เวกเตอร์คือเส้นทแยงของกล่อง',
      box: 'ขนาด |v| คือความยาวจากหางถึงหัว',
      walk: 'เดินตามแกนทีละด้าน\nไกลกว่าเดินตรงไปเสมอ',
      combine: 'บวกเวกเตอร์ให้เสร็จก่อน\n{{line}}',
      flat: 'สององค์ประกอบเป็นด้านประกอบมุมฉาก\nใช้พีทาโกรัสได้เลย',
      twice: 'พีทาโกรัสสองครั้ง\nบนพื้นก่อน แล้วตั้งขึ้นไป',
      floor: 'เส้นทแยงบนพื้น\nใช้พีทาโกรัส',
      rise: 'ตั้งขึ้นไปอีกด้าน\nใช้พีทาโกรัสอีกครั้ง',
      square: 'ยกกำลังสองทุกองค์ประกอบ แล้วบวก',
      square_root: 'ยกกำลังสอง บวก แล้วถอดราก\nได้ {{right}}',
      root: 'ถอดรากที่สอง ให้อยู่ในรูปอย่างง่าย\nได้ {{right}}',
      try: 'ตาคุณ ขนาดของเวกเตอร์นี้คือข้อใด',
      end: '|v| = √(a² + b² + c²)',
      hint_root: 'ยกกำลังสอง บวก แล้วอย่าลืมถอดราก',
      hint_walk: 'ขนาดคือเส้นตรง ไม่ใช่ทางเดินตามแกน',
      hint_add: 'ทางอ้อมยาวกว่าทางตรงเสมอ',
    },
    unit: {
      compare_squared: 'คุณตอบ {{mine}}\nหารด้วย {{divisor}}',
      compare_sum: 'คุณตอบ {{mine}}\nหารด้วยผลบวก {{divisor}}',
      arrow: 'เวกเตอร์หนึ่งหน่วย\nชี้ทางเดิม แต่ยาว 1',
      norm: 'หาขนาดก่อน: |v| = {{right}}',
      divide: 'หารทุกองค์ประกอบด้วย |v|\nลูกศรจึงหดเหลือยาว 1',
      dircos: 'หารทุกองค์ประกอบด้วย |v|\nได้โคไซน์แสดงทิศทาง',
      check: 'ตรวจ: ยกกำลังสองแล้วบวก\nได้ความยาว {{right}} พอดี',
      check_wrong: 'ที่ถูกยาว {{right}} พอดี\nแต่ที่ตอบมายาว {{theirs}}',
      scale: 'ต้องการยาว {{length}}\nจึงคูณ {{length}} เข้าทุกองค์ประกอบ',
      try: 'ตาคุณ ต้องหารด้วยอะไร',
      end: 'v ÷ |v| ได้เวกเตอร์หนึ่งหน่วย',
      hint: 'เวกเตอร์หนึ่งหน่วยยาว 1 จึงต้องหารด้วยขนาด',
    },
    dot: {
      compare_det: 'คุณตอบ {{mine}}\nคูณไขว้แบบดีเทอร์มิแนนต์',
      compare_cos: 'คุณตอบ {{mine}}\nแต่ลืมคูณ cos θ',
      compare_sin: 'คุณตอบ {{mine}}\nใช้ sin θ แต่ต้องใช้ cos θ',
      compare_perp: 'คุณตอบ k = {{mine}}\nใช้เงื่อนไขขนาน แต่โจทย์ให้ตั้งฉาก',
      intro_setup: 'ผลคูณเชิงสเกลาร์ u · v\nบอกว่าชี้ไปทางเดียวกันแค่ไหน',
      setup: 'ผลคูณเชิงสเกลาร์ u · v\nได้ผลเป็นจำนวนจริง',
      picture: 'u กับ v ทำมุมกัน',
      polar_picture: '|u| = {{u}}, |v| = {{v}}\nทำมุม {{theta}}° กัน',
      pair: 'ตัวแรกคู่ตัวแรก\nตัวที่สองคู่ตัวที่สอง',
      multiply: 'คูณแต่ละคู่',
      sum: 'บวกผลคูณทั้งหมด ได้ u · v = {{value}}',
      sign_acute: 'u · v เป็นบวก\nมุมระหว่างเวกเตอร์เป็นมุมแหลม',
      sign_right: 'u · v = 0\nเวกเตอร์ตั้งฉากกัน',
      sign_obtuse: 'u · v ติดลบ\nมุมระหว่างเวกเตอร์เป็นมุมป้าน',
      formula: 'u · v = |u||v| cos θ',
      cos: 'ค่าโคไซน์ของมุมนี้\n{{line}}',
      polar_sum: 'คูณทั้งสามตัว\nได้ u · v = {{value}}',
      perp_setup: 'u ตั้งฉากกับ v\nแปลว่า u · v = 0',
      equation: 'คูณคู่ตำแหน่งเดียวกัน แล้วบวก\n{{line}}',
      solve: 'แก้สมการ\n{{line}}',
      perp_sign: 'u · v = 0\nu ตั้งฉากกับ v จริง',
      try_pairs: 'ตาคุณ u · v ต้องคูณแบบไหน',
      try_polar: 'ตาคุณ u · v เท่ากับข้อใด',
      try_perp: 'ตาคุณ ตั้งฉากกันใช้เงื่อนไขไหน',
      hint_pairs: 'ตำแหน่งเดียวกันคูณกัน แล้วบวก',
      hint_polar: 'u · v ใช้ cos θ',
      hint_perp: 'ตั้งฉากกัน: u · v = 0',
      end: 'คู่ตำแหน่งเดียวกัน คูณแล้วบวก',
      end_polar: 'u · v = |u||v| cos θ',
      end_perp: 'ตั้งฉาก: u · v = 0\nขนาน: u = kv',
    },
    angle: {
      compare_abs: 'คุณตอบ {{mine}} ซึ่งเป็นมุมแหลม\nแต่ u · v ติดลบ',
      compare_squared: 'คุณตอบ {{mine}}\nหารด้วย |u|²|v|²',
      dot: 'หา u · v ก่อน ได้ {{value}}',
      norms: 'แล้วหาขนาดของแต่ละตัว',
      cos: 'cos θ = u · v ÷ |u||v|',
      fan: 'อ่านมุมจากโคไซน์\nได้ θ = {{theta}}°',
      fan_obtuse: 'โคไซน์ติดลบอยู่ฝั่งซ้าย\nจึงเป็นมุมป้าน θ = {{theta}}°',
      fan_between: 'อ่านมุมจากโคไซน์บนครึ่งวงกลม',
      try_angle: 'ตาคุณ θ คือมุมไหน',
      try_cos: 'ตาคุณ ตัวหารต้องเป็นอะไร',
      hint_angle: 'u · v ติดลบ แปลว่ามุมป้าน',
      hint_cos: 'ตัวหารคือขนาด ซึ่งยังมีรากอยู่',
      end: 'u · v บวกได้มุมแหลม\nติดลบได้มุมป้าน',
    },
    cross: {
      compare_sign: 'คุณตอบ {{mine}}\nลืมกลับเครื่องหมายองค์ประกอบกลาง',
      compare_order: 'คุณตอบ {{mine}} คือ {{reverse}}\nแต่โจทย์ถาม {{product}}',
      compare_each: 'คุณตอบ {{mine}}\nคูณตำแหน่งเดียวกัน ไม่ใช่ครอส',
      intro_setup: 'ผลคูณเชิงเวกเตอร์ u × v\nตั้งฉากกับทั้ง u และ v',
      setup: '{{product}}: เขียน i j k\nแล้วสองเวกเตอร์ใต้กัน',
      cover_i: '[r:ปิดหลัก i] คูณไขว้\n{{line}}',
      cover_j: '[c:ปิดหลัก j] คูณไขว้ แล้วกลับเครื่องหมาย\n{{line}}',
      cover_k: '[r:ปิดหลัก k] คูณไขว้\n{{line}}',
      result: '{{product}} = {{right}}',
      check: 'ตรวจ: ดอทกับทั้งสองตัวต้องได้ 0\n{{product}} ตั้งฉากกับทั้งสอง',
      flip: '{{reverse}} = −({{product}})\nสลับลำดับ ทิศกลับ',
      try_sign: 'ตาคุณ หลักกลางใช้เครื่องหมายอะไร',
      try_order: 'ตาคุณ {{reverse}} เท่ากับอะไร',
      try_each: 'ตาคุณ ผลคูณเชิงเวกเตอร์ต้องเป็นแบบไหน',
      hint_sign: 'เครื่องหมายเรียงเป็น + − +',
      hint_order: 'สลับลำดับ ทิศกลับ',
      hint_each: 'ต้องตั้งฉากกับทั้งสองตัว',
      bothPerp: 'ตั้งฉากกับทั้งสองตัว',
      bothParallel: 'ขนานกับทั้งสองตัว',
      end: '+ − + แล้วตรวจด้วยดอท',
    },
    area: {
      compare_dot: 'คุณตอบ {{mine}}\nใช้ดอท แต่พื้นที่ต้องใช้ครอส',
      compare_half: 'คุณตอบ {{mine}}\nแต่ลืมแบ่งครึ่ง',
      compare_signed: 'คุณตอบ {{mine}}\nแต่ปริมาตรไม่มีทางติดลบ',
      compare_product: 'คุณตอบ {{mine}}\nใช้ได้แค่กล่องที่ตั้งตรง',
      shape: 'u และ v เป็นด้านประชิด\nของสี่เหลี่ยมด้านขนาน',
      sides: 'หาด้านจากจุดก่อน\nAB = B − A, AC = C − A',
      cross: 'หา {{product}}',
      norm: 'ขนาดของครอสคือพื้นที่\nสี่เหลี่ยมด้านขนาน = {{right}}',
      half: 'สามเหลี่ยมเป็นครึ่งหนึ่ง\nพื้นที่ = {{right}}',
      box: 'u, v, w เป็นด้าน\nของทรงสี่เหลี่ยมด้านขนาน',
      tilt: 'กล่องเอียงเตี้ยกว่ากล่องตั้งตรง\nปริมาตรจึงน้อยกว่า |u||v||w|',
      base: '{{line}}\nขนาดเท่าพื้นที่ฐาน ตั้งฉากกับฐาน',
      dot: 'ดอทกับ u ได้ {{value}}\nคือฐาน × ความสูงจริง',
      abs: 'ปริมาตรคือค่าสัมบูรณ์\nปริมาตร = {{right}}',
      try_area: 'ตาคุณ พื้นที่ต้องใช้อะไร',
      try_half: 'ตาคุณ พื้นที่สามเหลี่ยมคือข้อใด',
      try_volume: 'ตาคุณ ปริมาตรคือข้อใด',
      hint_area: 'พื้นที่ใช้ขนาดของครอส',
      hint_half: 'สามเหลี่ยมเป็นครึ่งหนึ่งของสี่เหลี่ยมด้านขนาน',
      hint_signed: 'ปริมาตร = |u · (v × w)| ไม่ติดลบ',
      hint_product: 'กล่องเอียง ต้องใช้ u · (v × w)',
      end_area: 'พื้นที่ = |u × v|',
    },
  },
} as const;

export type VectorPromptKey = keyof typeof thVector.prompts;
export type VectorChoiceKey = keyof typeof thVector.choices;
export type VectorHintKey = keyof typeof thVector.hints;
export type VectorHintL1Key = keyof typeof thVector.hintL1;
export type VectorWorkedKey = keyof typeof thVector.worked;
export type VectorUnitId = keyof typeof thVector.units;
