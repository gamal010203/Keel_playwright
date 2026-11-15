import { createHmac } from 'node:crypto'; // استيراد دالة التشفير HMAC من مكتبة Node الأساسية
import { mkdirSync } from 'node:fs'; // استيراد دالة إنشاء المجلدات من وحدة التعامل مع الملفات
import { dirname, resolve } from 'node:path'; // استيراد دوال معالجة مسارات الملفات والمجلدات
import { test as setup, expect } from '@playwright/test'; // استيراد أداة الإعداد والتحقق من مكتبة Playwright Test
import { testCredentials } from './test-credentials.local.js'; // استيراد بيانات الاعتماد المحلية الخاصة ببيئة الاختبار
const authFile = resolve('playwright/.auth/owner.json'); // تحديد مسار ملف حفظ حالة الجلسة المصادق عليها
function decodeBase32(secret: string): Buffer { // تعريف دالة لفك تشفير المفتاح السري من صيغة Base32 إلى بايتات
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'; // تعريف أبجدية Base32 القياسية
  const normalized = secret.toUpperCase().replace(/[^A-Z2-7]/g, ''); // توحيد الأحرف إلى كبيرة وإزالة أي رموز غير صالحة أو مسافات
  let bits = ''; // متغير لتجميع البتات المستخرجة من كل حرف
  for (const char of normalized) { // المرور على كل حرف في المفتاح المنظف
    const value = alphabet.indexOf(char); // الحصول على القيمة الرقمية للحرف داخل أبجدية Base32
    bits += value.toString(2).padStart(5, '0'); // تحويل القيمة إلى 5 بتات ثنائية وإضافتها للسلسلة
  } // نهاية حلقة قراءة الأحرف
  const bytes: number[] = []; // مصفوفة لتخزين البايتات الناتجة
  for (let i = 0; i + 8 <= bits.length; i += 8) { // تقسيم سلسلة البتات إلى مجموعات من 8 بتات
    bytes.push(Number.parseInt(bits.slice(i, i + 8), 2)); // تحويل كل 8 بتات إلى بايت وإضافته للمصفوفة
  } // نهاية حلقة تجميع البايتات
  return Buffer.from(bytes); // إرجاع البايتات ككائن Buffer جاهز للتشفير
} // نهاية دالة فك تشفير Base32
function generateTotp(secret: string, stepSeconds = 30): string { // تعريف دالة توليد رمز التحقق الزمني TOTP من 6 أرقام
  const key = decodeBase32(secret); // فك تشفير المفتاح السري من Base32 إلى Buffer
  const counter = Math.floor(Date.now() / 1000 / stepSeconds); // حساب العداد الزمني الحالي مقسوماً على خطوة 30 ثانية
  const counterBuffer = Buffer.alloc(8); // إنشاء مخزن مؤقت بحجم 8 بايت للعداد الزمني
  counterBuffer.writeBigUInt64BE(BigInt(counter)); // كتابة قيمة العداد بصيغة Big-Endian داخل المخزن
  const hmac = createHmac('sha1', key).update(counterBuffer).digest(); // حساب توقيع HMAC باستخدام خوارزمية SHA-1
  const offset = hmac[hmac.length - 1] & 0x0f; // استخراج إزاحة البداية من آخر 4 بتات في التوقيع
  const binaryCode = // حساب الرقم الثنائي المكون من 31 بتاً بدءاً من الإزاحة
    ((hmac[offset] & 0x7f) << 24) | // أخذ 7 بتات من البايت الأول وإزاحتها لليسار
    ((hmac[offset + 1] & 0xff) << 16) | // أخذ البايت الثاني وإزاحته بمقدار 16 بت
    ((hmac[offset + 2] & 0xff) << 8) | // أخذ البايت الثالث وإزاحته بمقدار 8 بت
    (hmac[offset + 3] & 0xff); // أخذ البايت الرابع ودمجه مع البقية
  return (binaryCode % 1_000_000).toString().padStart(6, '0'); // أخذ باقي القسمة على مليون وتعبئته بأصفار ليصبح 6 أرقام
} // نهاية دالة توليد رمز TOTP
setup('authenticate as KEEL owner', async ({ page }) => { // تعريف خطوة الإعداد لتسجيل الدخول وحفظ الجلسة
  if (!testCredentials.account || !testCredentials.email || !testCredentials.password || !testCredentials.totpSecret) { // التحقق من توفر جميع بيانات الاعتماد المطلوبة قبل بدء الاختبار
    throw new Error('Missing KEEL test credentials in tests/test-credentials.local.ts or environment variables.'); // إيقاف التشغيل برسالة واضحة عند نقص بيانات الاعتماد
  } // نهاية شرط التحقق من بيانات الاعتماد
  await page.goto('https://keel.almohtawa.net'); // فتح صفحة تسجيل الدخول الخاصة بمنصة كيل
  await page.locator('#login-account').fill(testCredentials.account); // تعبئة حقل رقم الحساب من بيانات الاختبار
  await page.locator('#login-email').fill(testCredentials.email); // تعبئة حقل البريد الإلكتروني من بيانات الاختبار
  await page.locator('#login-password').fill(testCredentials.password); // تعبئة حقل كلمة المرور من بيانات الاختبار
  await page.locator('button[type="submit"]').click(); // النقر على زر تسجيل الدخول لإرسال البيانات
  const totpInput = page.locator('#login-totp'); // تحديد حقل إدخال رمز تطبيق المصادقة Microsoft Authenticator
  await totpInput.waitFor({ state: 'visible' }); // الانتظار حتى يظهر حقل رمز التحقق الثنائي في الصفحة
  const otp = generateTotp(testCredentials.totpSecret); // توليد رمز TOTP الحالي المكون من 6 أرقام
  await totpInput.fill(otp); // إدخال رمز التحقق المولّد تلقائياً في الحقل المخصص
  await page.locator('button[type="submit"]').click(); // النقر على زر التحقق لإتمام تسجيل الدخول
  await expect(page.getByRole('heading', { name: 'الملخص' })).toBeVisible(); // التحقق من ظهور عنوان لوحة التحكم العربي "الملخص"
  mkdirSync(dirname(authFile), { recursive: true }); // إنشاء مجلد حفظ الجلسة إذا لم يكن موجوداً مسبقاً
  await page.context().storageState({ path: authFile }); // حفظ حالة المتصفح المصادق عليها في ملف owner.json
}); // نهاية خطوة إعداد المصادقة

