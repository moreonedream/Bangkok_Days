import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { hash } from "bcryptjs";
import slugify from "slugify";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error("DATABASE_URL is required to run the seed");
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString }),
});

async function main() {
  console.log("🌱 Seeding database...");

  // 1. Create default admin user
  const adminPassword = await hash(process.env.DEFAULT_ADMIN_PASSWORD || "admin123", 12);
  const admin = await prisma.adminUser.upsert({
    where: { email: process.env.DEFAULT_ADMIN_EMAIL || "admin@bangkokdays.com" },
    update: {},
    create: {
      email: process.env.DEFAULT_ADMIN_EMAIL || "admin@bangkokdays.com",
      name: process.env.DEFAULT_ADMIN_NAME || "Admin",
      passwordHash: adminPassword,
      role: "SUPER_ADMIN",
      isActive: true,
    },
  });
  console.log(`  ✅ Admin user: ${admin.email}`);

  // 2. Create categories
  const categoryData = [
    { icon: "🍽️", names: { en: "Restaurant", ja: "レストラン", th: "ร้านอาหาร" } },
    { icon: "🍜", names: { en: "Japanese Food", ja: "和食", th: "อาหารญี่ปุ่น" } },
    { icon: "🍻", names: { en: "Bar", ja: "バー", th: "บาร์" } },
    { icon: "🎤", names: { en: "Karaoke", ja: "カラオケ", th: "คาราโอเกะ" } },
    { icon: "💆", names: { en: "Massage & Spa", ja: "マッサージ＆スパ", th: "นวดและสปา" } },
    { icon: "☕", names: { en: "Cafe", ja: "カフェ", th: "คาเฟ่" } },
    { icon: "🌙", names: { en: "Nightlife", ja: "ナイトライフ", th: "สถานบันเทิงกลางคืน" } },
    { icon: "🛒", names: { en: "Shopping", ja: "ショッピング", th: "ช้อปปิ้ง" } },
  ];

  for (const cat of categoryData) {
    const slug = slugify(cat.names.en, { lower: true });
    const category = await prisma.category.upsert({
      where: { slug },
      update: { icon: cat.icon },
      create: { slug, icon: cat.icon, sortOrder: categoryData.indexOf(cat) },
    });

    for (const [locale, name] of Object.entries(cat.names)) {
      await prisma.categoryTranslation.upsert({
        where: { categoryId_locale: { categoryId: category.id, locale } },
        update: { name },
        create: { categoryId: category.id, locale, name },
      });
    }
  }
  console.log(`  ✅ ${categoryData.length} categories`);

  // 3. Create areas
  const areaData = [
    {
      names: { en: "Sukhumvit", ja: "スクンビット", th: "สุขุมวิท" },
      children: [
        { names: { en: "Asoke", ja: "アソーク", th: "อโศก" } },
        { names: { en: "Phrom Phong", ja: "プロンポン", th: "พร้อมพงษ์" } },
        { names: { en: "Thonglor", ja: "トンロー", th: "ทองหล่อ" } },
        { names: { en: "Ekkamai", ja: "エカマイ", th: "เอกมัย" } },
        { names: { en: "Nana", ja: "ナナ", th: "นานา" } },
        { names: { en: "On Nut", ja: "オンヌット", th: "อ่อนนุช" } },
      ],
    },
    {
      names: { en: "Silom / Sathorn", ja: "シーロム／サトーン", th: "สีลม/สาทร" },
      children: [
        { names: { en: "Silom", ja: "シーロム", th: "สีลม" } },
        { names: { en: "Sala Daeng", ja: "サラデーン", th: "ศาลาแดง" } },
        { names: { en: "Chong Nonsi", ja: "チョンノンシー", th: "ช่องนนทรี" } },
      ],
    },
    {
      names: { en: "Siam / Ratchaprasong", ja: "サイアム／ラチャプラソン", th: "สยาม/ราชประสงค์" },
      children: [
        { names: { en: "Siam", ja: "サイアム", th: "สยาม" } },
        { names: { en: "Chidlom", ja: "チットロム", th: "ชิดลม" } },
      ],
    },
    {
      names: { en: "Khao San / Old Town", ja: "カオサン／旧市街", th: "ข้าวสาร/เมืองเก่า" },
    },
    {
      names: { en: "Riverside", ja: "リバーサイド", th: "ริมแม่น้ำ" },
    },
  ];

  for (const areaItem of areaData) {
    const slug = slugify(areaItem.names.en, { lower: true });
    const area = await prisma.area.upsert({
      where: { slug },
      update: {},
      create: { slug },
    });

    for (const [locale, name] of Object.entries(areaItem.names)) {
      await prisma.areaTranslation.upsert({
        where: { areaId_locale: { areaId: area.id, locale } },
        update: { name },
        create: { areaId: area.id, locale, name },
      });
    }

    if (areaItem.children) {
      for (const child of areaItem.children) {
        const childSlug = slugify(child.names.en, { lower: true });
        const childArea = await prisma.area.upsert({
          where: { slug: childSlug },
          update: { parentId: area.id },
          create: { slug: childSlug, parentId: area.id },
        });

        for (const [locale, name] of Object.entries(child.names)) {
          await prisma.areaTranslation.upsert({
            where: { areaId_locale: { areaId: childArea.id, locale } },
            update: { name },
            create: { areaId: childArea.id, locale, name },
          });
        }
      }
    }
  }
  console.log(`  ✅ ${areaData.length} parent areas with children`);

  // 4. Create tags
  const tagData = [
    { en: "Family Friendly", ja: "ファミリー向け", th: "เหมาะสำหรับครอบครัว" },
    { en: "Late Night", ja: "深夜営業", th: "เปิดดึก" },
    { en: "Delivery Available", ja: "デリバリー可", th: "มีบริการจัดส่ง" },
    { en: "Halal", ja: "ハラール", th: "ฮาลาล" },
    { en: "Vegetarian", ja: "ベジタリアン", th: "มังสวิรัติ" },
    { en: "Rooftop", ja: "ルーフトップ", th: "ดาดฟ้า" },
    { en: "Live Music", ja: "ライブミュージック", th: "ดนตรีสด" },
    { en: "Japanese Staff", ja: "日本人スタッフ", th: "พนักงานญี่ปุ่น" },
    { en: "Japanese Menu", ja: "日本語メニュー", th: "เมนูภาษาญี่ปุ่น" },
    { en: "Parking", ja: "駐車場あり", th: "ที่จอดรถ" },
    { en: "Private Room", ja: "個室あり", th: "ห้องส่วนตัว" },
    { en: "WiFi", ja: "WiFi", th: "WiFi" },
  ];

  for (const tagItem of tagData) {
    const slug = slugify(tagItem.en, { lower: true });
    const tag = await prisma.tag.upsert({
      where: { slug },
      update: {},
      create: { slug },
    });

    for (const [locale, name] of Object.entries(tagItem)) {
      await prisma.tagTranslation.upsert({
        where: { tagId_locale: { tagId: tag.id, locale } },
        update: { name },
        create: { tagId: tag.id, locale, name },
      });
    }
  }
  console.log(`  ✅ ${tagData.length} tags`);

  // 5. Create subscription plans
  const planData = [
    {
      name: "Free",
      slug: "free",
      price: 0,
      currency: "THB",
      features: ["Basic listing", "1 photo", "Contact info"],
      priority: 0,
    },
    {
      name: "Standard",
      slug: "standard",
      price: 990,
      currency: "THB",
      features: ["Enhanced listing", "5 photos", "Priority search", "Google Map embed"],
      priority: 1,
    },
    {
      name: "Premium",
      slug: "premium",
      price: 2490,
      currency: "THB",
      features: [
        "Featured listing",
        "10 photos",
        "Top search placement",
        "Google Map embed",
        "Custom banner",
        "Analytics dashboard",
      ],
      priority: 2,
    },
  ];

  for (const plan of planData) {
    const {
      name,
      slug,
      price,
      currency,
      features,
      priority,
      description,
      stripePriceId,
      isActive,
    } = plan as {
      name: string;
      slug: string;
      price: number;
      currency: string;
      features: string[];
      priority?: number;
      description?: string | null;
      stripePriceId?: string | null;
      isActive?: boolean;
    };

    const planData = {
      name,
      slug,
      price,
      currency,
      features,
      priority,
      description,
      stripePriceId,
      isActive,
    };

    await prisma.subscriptionPlan.upsert({
      where: { slug },
      update: planData,
      create: planData,
    });
  }
  console.log(`  ✅ ${planData.length} subscription plans`);

  console.log("\n🎉 Seeding complete!");
}

main()
  .catch((e) => {
    console.error("❌ Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
