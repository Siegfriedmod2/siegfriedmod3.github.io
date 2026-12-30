/* One entry per mod. Keep the id when changing versions so bookmarks survive.
   Each entry uses the image assets/<id>.webp. The two labels are Thai and English.
   Only a release with status "available" and a file in downloads/ gets a download link.
   A dedicated page is optional. Other entries open a bilingual detail view. */
window.SIEGFRIED_MODS = [
  {
    id: 'ancient-realms', title: 'Ancient Realms', status: 'available',
    version: '0.7', file: 'AncientRealms-0.7.mcaddon', page: './ancient-realms.html',
    category: ['วางกลยุทธ์', 'Strategy'], icon: 'sword',
    summary: ['สร้างสนามรบ จัดทัพ และสั่งการทหารสองฝ่ายได้สูงสุด 200 นาย', 'Build arenas, arrange formations and command two armies of up to 200 units in total.'],
    tags: 'battle simulator tactics sandbox สงคราม จัดทัพ กองทัพ โรมัน อัศวิน รบ ปราสาท เบดร็อก 26.71'
  },
  {
    id: 'defense-armory', title: 'Defense Armory', subtitle: 'MCA 1', status: 'building',
    category: ['อุปกรณ์', 'Equipment'], icon: 'shield',
    summary: ['โปรเจกต์แอดออนแนวชุดเกราะและอุปกรณ์ป้องกันตัวสำหรับโลก Bedrock ภาพปกเป็นภาพแนวคิด รายการไอเทมยังอยู่ระหว่างออกแบบ', 'A Bedrock project about armor and defensive gear. The cover is concept art, and the item list is still being designed.'],
    tags: 'armor armour shield gear ดาบ โล่ ชุดเกราะ อาวุธ'
  },
  {
    id: 'sky-isles', title: 'Sky Isles', status: 'concept',
    category: ['ผจญภัย', 'Adventure'], icon: 'map',
    summary: ['ลองจินตนาการถึงเส้นทางสำรวจหมู่เกาะลอยฟ้า แต่ละเกาะมีชิ้นส่วนแผนที่ซ่อนอยู่ เก็บให้ครบเพื่อหาทางเข้าปราสาทเหนือเมฆ', 'Imagine exploring a chain of floating islands. A map fragment hidden on each one reveals the route to a castle above the clouds.'],
    tags: 'skyblock island castle floating ฟ้า เกาะ ปราสาท แผนที่ ลอยฟ้า'
  },
  {
    id: 'wild-companions', title: 'Wild Companions', status: 'concept',
    category: ['สัตว์เลี้ยง', 'Pets'], icon: 'paw',
    summary: ['เพื่อนร่วมทางสองตัวที่รู้จักป่าคนละแบบ จิ้งจอกตามกลิ่นของที่ซ่อนอยู่ตามพุ่มไม้ ส่วนนกฮูกช่วยมองหาเส้นทางตอนกลางคืน', 'Two forest companions with different talents. A fox sniffs out treasures in the brush and an owl scouts a path at night.'],
    tags: 'animals pet fox owl wild mobs สัตว์ป่า เพื่อน จิ้งจอก นกฮูก'
  },
  {
    id: 'arcane-codex', title: 'Arcane Codex', status: 'concept',
    category: ['เวทมนตร์', 'Magic'], icon: 'magic',
    summary: ['สมุดเวทที่เติมคาถาได้ทีละหน้า ลองจับคู่รูนแสงกับรูนลมเพื่อสร้างลูกไฟเล็ก ๆ ที่ลอยนำทางในถ้ำ', 'A spellbook filled one page at a time. Combine light and wind runes to summon a floating spark that guides you through caves.'],
    tags: 'magic spells wizard spellbook fantasy จอมเวท เวทย์ พ่อมด หนังสือ แฟนตาซี'
  },
  {
    id: 'cozy-workshop', title: 'Cozy Workshop', status: 'concept',
    category: ['ก่อสร้าง', 'Building'], icon: 'home',
    summary: ['เวิร์กช็อปสำหรับคนชอบแต่งบ้าน ลองใช้ไม้แต่ละชนิดทำชั้นหนังสือ เก้าอี้ และกระถางดอกไม้ให้เข้ากับกระท่อมของคุณ', 'A workshop for decorating a cottage. Imagine crafting shelves, chairs and flower boxes from different kinds of wood to match your home.'],
    tags: 'build craft furniture house decor บ้าน สร้างบ้าน เฟอร์นิเจอร์ ตกแต่ง'
  }
];
