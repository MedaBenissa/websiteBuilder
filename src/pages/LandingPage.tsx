import {
    ArrowRight,
    BarChart3,
    Check,
    ChevronDown,
    ClipboardList,
    CreditCard,
    Landmark,
    Package,
    ShieldCheck,
    Store,
    Truck,
    Users,
    type LucideIcon,
} from "lucide-react";
import { Link } from "react-router";

import LanguageSwitcher from "../Components/LanguageSwitcher";
import { useI18n } from "../i18n/I18nProvider";

type Feature = {
    title: string;
    description: string;
    icon: LucideIcon;
};

const featureIcons = [BarChart3, Package, ClipboardList, Truck, CreditCard, Landmark, Store, Users];

export default function LandingPage() {
    const { locale } = useI18n();
    const isArabic = locale === "ar";

    const copy = isArabic ? {
        brandLine: "المسار الذكي لتجارتك",
        nav: ["المنصة", "الطريقة", "المالية", "الأسعار"],
        signIn: "تسجيل الدخول",
        startFree: "ابدأ مجاناً لمدة شهرين",
        heroEyebrow: "نظام تشغيل متكامل للمتاجر الإلكترونية",
        heroTitle: "أدِر متجرك بالكامل من منصة واحدة.",
        heroDescription: "أنشئ واجهة متجرك، وأدِر المنتجات والطلبات والعملاء والشحن والمالية من مساحة عمل واحدة مصممة للتاجر الجاد.",
        noCard: "شهران مجاناً · لا رسوم · لا تحتاج إلى بطاقة أو وسيلة دفع للبدء",
        viewPlatform: "استكشف المنصة",
        dashboard: "لوحة العمليات",
        today: "اليوم",
        revenue: "إيرادات هذا الشهر",
        profit: "صافي الربح",
        orders: "طلبات تحتاج متابعة",
        lowStock: "تنبيه مخزون",
        recentOrders: "أحدث الطلبات",
        orderNumber: "طلب #000128",
        orderStatus: "جاهز للشحن",
        orderNumberTwo: "طلب #000127",
        paymentStatus: "تم الدفع عبر Ezone Pay",
        sales: "أداء المبيعات",
        connected: "العمليات متصلة",
        trust: ["كل عملية في مكان واحد", "تكاملات محلية تناسب عملك", "بيانات واضحة لقرارات أفضل"],
        platformEyebrow: "منصة متكاملة لعمليات المتجر",
        platformTitle: "ما يحتاجه متجرك للعمل بثبات.",
        platformDescription: "تتصل الأدوات اليومية ببعضها حتى يتفرغ فريقك للبيع وخدمة العملاء، بدلاً من متابعة الملفات والأدوات المتفرقة.",
        features: [
            ["لوحة تحليلات مباشرة", "تابع الإيرادات والأرباح والطلبات والمؤشرات اليومية من نظرة واحدة."],
            ["إدارة المنتجات والمخزون", "تحكم بالكتالوج والأسعار والمخزون والصور والتفاصيل من مكان واحد."],
            ["إدارة الطلبات", "تابع كل طلب من إنشائه حتى تسليمه، مع حالة واضحة لكل خطوة."],
            ["شحن متصل", "اربط درب السبيل وجهّز الشحنات وتابع التنفيذ من داخل سير عمل الطلب."],
            ["خيارات دفع متصلة", "أضف مزودي الدفع الذين تختارهم، واعرض خيارات التحويل المصرفي بوضوح لعملائك."],
            ["نظام مالي مدعوم بـ ERPNext", "اربط المبيعات والتكاليف والسجلات المالية بسير عمل أكثر انتظاماً."],
            ["منشئ متجر بدون كود", "أنشئ وانشر واجهة متجر احترافية تعكس علامتك التجارية، بدون تطوير منفصل."],
            ["إدارة العملاء", "اجمع بيانات العملاء وسجل طلباتهم في قاعدة واحدة تساعدك على خدمتهم بشكل أفضل."],
        ],
        workflowEyebrow: "سير عمل واضح من البداية",
        workflowTitle: "من التسجيل إلى التشغيل اليومي في أربع خطوات.",
        steps: [
            ["01", "أنشئ حسابك", "ابدأ التجربة المجانية خلال دقائق، من دون بطاقة أو التزام مسبق."],
            ["02", "ابنِ متجرك", "أضف هويتك ومنتجاتك وأسعارك وصورك، ثم جهّز واجهة البيع."],
            ["03", "اربط عملياتك", "فعّل الشحن وخيارات الدفع والتكاملات المناسبة لطريقة عملك."],
            ["04", "أدِر كل شيء", "تابع الطلبات والعملاء والبيانات المالية من لوحة تشغيل واحدة."],
        ],
        financeEyebrow: "ميزة تمنحك رؤية أعمق",
        financeTitle: "اعرف الصورة المالية الكاملة، لا مجرد تفاصيل الطلبات.",
        financeDescription: "تكامل ERPNext يربط نشاط متجرك اليومي بسير عملك المالي، ليمنحك رؤية أوضح للمبيعات والتكاليف والأرباح مع نمو تجارتك.",
        financePoints: ["رؤية أوضح للإيرادات والأرباح بجانب نشاط المتجر", "تنظيم أفضل بين العمليات اليومية والسجلات المالية", "أساس مالي منظم يدعم توسع تجارتك"],
        financeFlow: ["الطلبات", "المبيعات", "التكاليف", "الأرباح", "ERPNext"],
        pricingEyebrow: "ابدأ بلا مخاطرة",
        pricingTitle: "شهران كاملان لتبني وتشغّل متجرك مجاناً.",
        pricingDescription: "اختبر المنصة، أنشئ متجرك، واربط عملياتك قبل أي رسوم اشتراك.",
        pricingPoints: ["لا توجد رسوم خلال أول شهرين", "لا تحتاج إلى بطاقة أو وسيلة دفع", "وصول كامل إلى أدوات تشغيل متجرك"],
        pricingCta: "ابدأ تجربتك المجانية",
        faqEyebrow: "أسئلة شائعة",
        faqTitle: "إجابات واضحة قبل أن تبدأ.",
        faqs: [
            ["هل أحتاج إلى مطور لإنشاء متجري؟", "لا. يمكنك إنشاء واجهة متجرك وإضافة المنتجات ونشرها من المنصة بدون كتابة كود."],
            ["هل أحتاج إلى بطاقة أو دفع للاشتراك؟", "لا. تبدأ بشهرين مجانيين بالكامل ولا تحتاج إلى بطاقة أو وسيلة دفع للبدء."],
            ["هل يمكنني بيع منتجات مادية ورقمية؟", "نعم. يمكنك إدارة المنتجات المادية والرقمية ضمن كتالوج وطلبات متجر واحد."],
            ["هل تعالج سمارت مسار مدفوعات العملاء؟", "لا. المدفوعات تتم عبر مزود الدفع الذي تربطه أو بالتحويل المصرفي المباشر بين العميل والتاجر. سمارت مسار يعرض الحالة ويساعدك على إدارة العملية."],
        ],
        finalTitle: "ابدأ تشغيل متجرك بوضوح أكبر.",
        finalDescription: "اجمع واجهة المتجر والعمليات اليومية والبيانات التي تحتاجها في مكان واحد.",
        footerDescription: "منصة تشغيل متكاملة للتجار الذين يريدون إدارة أوضح ونمواً منظماً.",
        footerGroups: [
            ["المنصة", "المزايا", "منشئ المتجر", "التكاملات"],
            ["الدعم", "مركز المساعدة", "تواصل معنا", "الإبلاغ عن مشكلة"],
            ["الشركة", "الخصوصية", "الشروط", "تسجيل الدخول"],
        ],
        copyright: "© سمارت مسار. جميع الحقوق محفوظة.",
    } : {
        brandLine: "The smarter path for commerce",
        nav: ["Platform", "How it works", "Finance", "Pricing"],
        signIn: "Sign in",
        startFree: "Start 2 months free",
        heroEyebrow: "The all-in-one operating system for online stores",
        heroTitle: "Run your entire store from one platform.",
        heroDescription: "Build your storefront and manage products, orders, customers, shipping, and finance from one workspace built for serious merchants.",
        noCard: "2 months free · No charges · No card or payment method required",
        viewPlatform: "Explore the platform",
        dashboard: "Operations dashboard",
        today: "Today",
        revenue: "Revenue this month",
        profit: "Net profit",
        orders: "Orders need attention",
        lowStock: "Low-stock alert",
        recentOrders: "Recent orders",
        orderNumber: "Order #000128",
        orderStatus: "Ready to ship",
        orderNumberTwo: "Order #000127",
        paymentStatus: "Paid through Ezone Pay",
        sales: "Sales performance",
        connected: "Operations connected",
        trust: ["One place for daily operations", "Local integrations that fit your business", "Clear data for better decisions"],
        platformEyebrow: "One system for store operations",
        platformTitle: "What your store needs to run with confidence.",
        platformDescription: "Your day-to-day tools stay connected, so your team can spend more time selling and serving customers—not chasing disconnected files and systems.",
        features: [
            ["Live analytics dashboard", "See revenue, profit, orders, and the metrics that matter to your day in one view."],
            ["Product and inventory management", "Control your catalog, pricing, stock, media, and product details from one place."],
            ["Order management", "Follow every order from creation to delivery with a clear status at every step."],
            ["Connected shipping", "Connect Darb Assabil, prepare shipments, and manage fulfillment inside your order workflow."],
            ["Connected payment options", "Offer the payment providers you choose and present direct bank-transfer details clearly to customers."],
            ["Finance, powered by ERPNext", "Connect sales, costs, and financial records in a more structured operational workflow."],
            ["No-code store builder", "Build and publish a professional storefront that reflects your brand—without separate development."],
            ["Customer management", "Keep customer details and order history together, so you can serve every relationship better."],
        ],
        workflowEyebrow: "A clear path from setup to operations",
        workflowTitle: "From sign-up to daily operations in four steps.",
        steps: [
            ["01", "Create your account", "Start your free trial in minutes, with no card and no upfront commitment."],
            ["02", "Build your store", "Add your identity, products, prices, and imagery, then prepare your storefront."],
            ["03", "Connect your operations", "Enable the shipping, payment, and workflow integrations that fit your business."],
            ["04", "Manage everything", "Track orders, customers, and financial activity from one operational dashboard."],
        ],
        financeEyebrow: "A differentiator for growing merchants",
        financeTitle: "See the financial picture, not only individual orders.",
        financeDescription: "ERPNext integration connects your store’s daily activity with your financial workflow, giving you a clearer view of sales, costs, and profit as your business grows.",
        financePoints: ["Revenue and profit visibility beside live store activity", "A more organized handoff between daily operations and financial records", "A structured financial foundation for a growing business"],
        financeFlow: ["Orders", "Sales", "Costs", "Profit", "ERPNext"],
        pricingEyebrow: "Start without upfront risk",
        pricingTitle: "Two full months to build and run your store—free.",
        pricingDescription: "Try the platform, create your storefront, and connect your operations before any subscription charge begins.",
        pricingPoints: ["No charges for the first 2 months", "No card or payment method required", "Full access to your store operations tools"],
        pricingCta: "Start your free trial",
        faqEyebrow: "Frequently asked questions",
        faqTitle: "Clear answers before you start.",
        faqs: [
            ["Do I need a developer to build my store?", "No. You can create your storefront, add products, and publish it from the platform without writing code."],
            ["Do I need a card or payment to sign up?", "No. Your first two months are completely free, with no card or payment method required to begin."],
            ["Can I sell physical and digital products?", "Yes. You can manage physical and digital products in one catalog and one store order flow."],
            ["Does Smart Masar process customer payments?", "No. Payments are completed through the provider you connect or by direct bank transfer between customer and merchant. Smart Masar displays the status and helps you manage the workflow."],
        ],
        finalTitle: "Start running your store with more clarity.",
        finalDescription: "Bring your storefront, daily operations, and the business data you need into one place.",
        footerDescription: "A complete commerce operations platform for merchants who want clearer management and more structured growth.",
        footerGroups: [
            ["Platform", "Features", "Store builder", "Integrations"],
            ["Support", "Help center", "Contact us", "Report an issue"],
            ["Company", "Privacy", "Terms", "Sign in"],
        ],
        copyright: "© Smart Masar. All rights reserved.",
    };

    const features: Feature[] = copy.features.map(([title, description], index) => ({
        title,
        description,
        icon: featureIcons[index],
    }));

    return (
        <main className="min-h-screen overflow-hidden bg-[#F7F5F1] text-[#0B1F33]">
            <div className="bg-[#071725] px-5 py-2.5 text-center text-xs font-bold text-[#FFF8EA] sm:text-sm">
                <span className="me-2 inline-block rounded-full bg-[#D98A16] px-2.5 py-0.5 text-[10px] font-black uppercase tracking-[0.12em] text-[#0B1F33]">{isArabic ? "عرض الإطلاق" : "Launch offer"}</span>
                {copy.noCard}
            </div>
            <header className="sticky top-0 z-40 border-b border-[#0B1F33]/10 bg-[#F7F5F1]/95 backdrop-blur">
                <div className="mx-auto flex h-[76px] max-w-[86rem] items-center justify-between px-5 sm:px-8 lg:px-10">
                    <Link to="/" className="flex items-center gap-3" aria-label="Smart Masar home">
                        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0B1F33] text-lg font-black text-[#D98A16] shadow-[4px_4px_0_#D98A16]">S</span>
                        <span className="text-start"><strong className="block text-base tracking-tight">Smart Masar</strong><span className="block text-[11px] font-medium text-slate-500">{copy.brandLine}</span></span>
                    </Link>
                    <nav className="hidden items-center gap-8 text-sm font-semibold text-slate-600 lg:flex">
                        {copy.nav.map((label, index) => <a key={label} href={["#platform", "#how-it-works", "#finance", "#pricing"][index]} className="transition hover:text-[#D98A16]">{label}</a>)}
                    </nav>
                    <div className="flex items-center gap-2 sm:gap-3">
                        <LanguageSwitcher className="!h-10 !rounded-md !border-[#0B1F33] !bg-white !px-3 !text-[#0B1F33] !shadow-none hover:!border-[#D98A16] hover:!bg-[#FFF8EA] hover:!text-[#0B1F33] focus-visible:!ring-2 focus-visible:!ring-[#D98A16]/40" />
                        <Link to="/sign-in" className="hidden px-2 py-2 text-sm font-bold text-[#0B1F33] sm:inline-flex">{copy.signIn}</Link>
                        <Link to="/sign-up" className="inline-flex min-h-10 items-center rounded-xl bg-[#D98A16] px-3 text-sm font-bold text-[#0B1F33] shadow-sm transition hover:-translate-y-0.5 hover:bg-[#c77b10] sm:px-4">{copy.startFree}</Link>
                    </div>
                </div>
            </header>

            <section className="relative isolate overflow-hidden bg-[#071725]">
                <div aria-hidden="true" className="absolute -start-44 top-0 h-[34rem] w-[34rem] rounded-full bg-[#D98A16]/20 blur-[120px]" />
                <div aria-hidden="true" className="absolute -end-48 bottom-0 h-[30rem] w-[30rem] rounded-full bg-[#1C4565]/60 blur-[100px]" />
                <div className="relative mx-auto grid max-w-[86rem] items-center gap-12 px-5 py-16 sm:px-8 lg:grid-cols-[0.88fr_1.12fr] lg:px-10 lg:py-28">
                    <div dir={isArabic ? "rtl" : "ltr"} className="max-w-xl text-start">
                        <p className="inline-flex items-center gap-2 rounded-full border border-[#F6C36E]/35 bg-[#0B1F33]/70 px-3 py-1.5 text-xs font-bold text-[#F6C36E]"><Store size={14} />{copy.heroEyebrow}</p>
                        <h1 className="mt-6 text-4xl font-black leading-[1.04] tracking-[-0.04em] text-white sm:text-5xl xl:text-[4.35rem]">{copy.heroTitle}</h1>
                        <p className="mt-6 max-w-xl text-base leading-8 text-slate-300 sm:text-lg">{copy.heroDescription}</p>
                        <div className="mt-8 flex flex-wrap gap-3">
                            <Link to="/sign-up" className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-[#D98A16] px-5 text-sm font-bold text-[#0B1F33] shadow-[0_10px_30px_rgba(217,138,22,0.26)] transition hover:-translate-y-0.5 hover:bg-[#F6C36E]">{copy.startFree}<ArrowRight size={17} className="rtl:rotate-180" /></Link>
                            <a href="#platform" className="inline-flex min-h-12 items-center gap-2 rounded-xl border border-white/25 px-5 text-sm font-bold text-white transition hover:border-[#F6C36E] hover:bg-white/5">{copy.viewPlatform}<ArrowRight size={17} className="rtl:rotate-180" /></a>
                        </div>
                        <div className="mt-10 grid max-w-lg grid-cols-3 gap-3 border-t border-white/15 pt-6">
                            {copy.trust.map((item, index) => <div key={item} className="text-start"><p className="text-lg font-black text-[#F6C36E]">{["01", "02", "03"][index]}</p><p className="mt-1 text-xs leading-5 text-slate-300">{item}</p></div>)}
                        </div>
                    </div>

                    <div dir={isArabic ? "rtl" : "ltr"} className="relative rounded-[1.8rem] border border-white/15 bg-[#102B45]/85 p-2 shadow-[0_32px_80px_rgba(0,0,0,0.28)] sm:p-4">
                        <span className="absolute -top-4 -end-3 hidden rounded-full bg-[#D98A16] px-3 py-2 text-xs font-black text-[#0B1F33] shadow-lg sm:block">+18.4% {isArabic ? "نمو المبيعات" : "sales growth"}</span>
                        <span className="absolute -bottom-4 -start-3 hidden rounded-full border border-white/15 bg-[#0B1F33] px-3 py-2 text-xs font-bold text-[#F6C36E] shadow-lg sm:block">● {isArabic ? "العمليات متصلة" : "operations connected"}</span>
                        <div className="rounded-[1.15rem] bg-white p-3 sm:p-5">
                        <div className="flex items-center justify-between border-b border-[#0B1F33]/15 pb-4"><div className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full bg-[#D98A16]" /><span className="h-2.5 w-2.5 rounded-full bg-[#0B1F33]/25" /><span className="h-2.5 w-2.5 rounded-full bg-[#0B1F33]/25" /></div><span className="rounded-md border border-[#0B1F33]/20 px-2.5 py-1 text-[11px] font-semibold text-[#0B1F33]">{copy.dashboard}</span></div>
                        <div className="grid gap-4 py-5 sm:grid-cols-[1.08fr_0.92fr]">
                            <div><div className="flex items-start justify-between"><div><p className="text-xs font-semibold text-slate-500">{copy.sales}</p><p className="mt-1 text-2xl font-black text-[#0B1F33]">12,480 <span className="text-sm text-slate-500">LYD</span></p></div><span className="rounded-md bg-[#D98A16] px-2.5 py-1 text-[11px] font-bold text-[#0B1F33]">+18.4%</span></div><div className="mt-5 flex h-28 items-end gap-2 border-b border-[#0B1F33]/15 pb-1">{[42, 57, 49, 74, 63, 90, 82, 100].map((height, index) => <span key={index} style={{ height: `${height}%` }} className={`flex-1 rounded-t-sm ${index === 7 ? "bg-[#D98A16]" : "bg-[#0B1F33]/25"}`} />)}</div><div className="mt-3 flex justify-between text-[10px] font-medium text-slate-400"><span>01</span><span>08</span><span>15</span><span>22</span><span>30</span></div></div>
                            <div className="grid grid-cols-2 gap-3"><DashboardMetric label={copy.revenue} value="18,960" /><DashboardMetric label={copy.profit} value="6,420" /><DashboardMetric label={copy.orders} value="14" amber /><DashboardMetric label={copy.lowStock} value="3" /></div>
                        </div>
                        <div className="grid gap-3 border-t border-[#0B1F33]/15 pt-4 sm:grid-cols-[1.25fr_0.75fr]"><div className="rounded-lg bg-[#0B1F33] p-3"><p className="text-xs font-bold text-white">{copy.recentOrders}</p><div className="mt-3 space-y-2"><OrderRow order={copy.orderNumber} status={copy.orderStatus} /><OrderRow order={copy.orderNumberTwo} status={copy.paymentStatus} /></div></div><div className="rounded-lg border border-[#D98A16]/60 bg-[#FFF8EA] p-3"><p className="text-xs font-bold text-[#0B1F33]">{copy.connected}</p><div className="mt-3 space-y-2 text-xs text-[#0B1F33]"><p className="flex items-center gap-2"><Check size={14} className="text-[#D98A16]" />Darb Assabil</p><p className="flex items-center gap-2"><Check size={14} className="text-[#D98A16]" />Ezone Pay</p><p className="flex items-center gap-2"><Check size={14} className="text-[#D98A16]" />ERPNext</p></div></div></div>
                        </div>
                    </div>
                </div>
            </section>

            <section className="border-b border-[#0B1F33]/10 bg-[#FFF8EA]"><div className="mx-auto grid max-w-[86rem] gap-5 px-5 py-6 sm:grid-cols-3 sm:px-8 lg:px-10">{copy.trust.map((item) => <p key={item} className="flex items-center gap-3 text-sm font-black text-[#0B1F33]"><span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#D98A16]/60 bg-white text-[#D98A16]"><ShieldCheck size={16} /></span>{item}</p>)}</div></section>

            <section id="platform" className="scroll-mt-5 px-5 py-24 sm:px-8 lg:px-10 lg:py-36">
                <div className="mx-auto max-w-[86rem]">
                    <div className="grid items-center gap-12 lg:grid-cols-[0.8fr_1.2fr] lg:gap-20">
                        <div dir={isArabic ? "rtl" : "ltr"} className="text-start">
                            <p className="text-xs font-bold uppercase tracking-[0.15em] text-[#D98A16]">{copy.platformEyebrow}</p>
                            <h2 className="mt-5 max-w-xl text-4xl font-black leading-[1.06] tracking-[-0.045em] sm:text-5xl">{copy.platformTitle}</h2>
                            <p className="mt-6 max-w-lg leading-8 text-slate-600">{copy.platformDescription}</p>
                            <a href="#how-it-works" className="mt-8 inline-flex items-center gap-2 border-b-2 border-[#D98A16] pb-1 text-sm font-black text-[#0B1F33] transition hover:text-[#D98A16]">{copy.viewPlatform}<ArrowRight size={16} className="rtl:rotate-180" /></a>
                            <div className="mt-12 grid grid-cols-3 border-y border-[#0B1F33]/10 py-5">
                                {copy.trust.map((item, index) => <div key={item} className="px-3 first:ps-0"><p className="text-2xl font-black text-[#D98A16]">0{index + 1}</p><p className="mt-2 text-xs leading-5 text-slate-600">{item}</p></div>)}
                            </div>
                        </div>

                        <div dir={isArabic ? "rtl" : "ltr"} className="relative min-h-[31rem] overflow-hidden rounded-[2rem] bg-[#0B1F33] p-5 shadow-[20px_20px_0_rgba(217,138,22,0.22)] sm:p-8">
                            <div aria-hidden="true" className="absolute -end-24 -top-24 h-64 w-64 rounded-full border-[28px] border-[#D98A16]/30" />
                            <div aria-hidden="true" className="absolute -bottom-20 -start-10 h-64 w-64 rounded-full bg-[#1B4668]/70 blur-3xl" />
                            <div className="relative mx-auto max-w-xl rounded-2xl border border-white/15 bg-[#102B45] p-4 shadow-2xl sm:p-6">
                                <div className="flex items-center justify-between border-b border-white/10 pb-4">
                                    <div className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full bg-[#D98A16]" /><span className="h-2.5 w-2.5 rounded-full bg-white/25" /><span className="h-2.5 w-2.5 rounded-full bg-white/25" /></div>
                                    <span className="rounded-full border border-white/15 px-3 py-1 text-[10px] font-bold text-slate-200">{copy.dashboard}</span>
                                </div>
                                <div className="mt-5 grid grid-cols-3 gap-3">
                                    <LandingMetric label={copy.revenue} value="18,960" />
                                    <LandingMetric label={copy.profit} value="6,420" />
                                    <LandingMetric label={copy.orders} value="14" emphasis />
                                </div>
                                <div className="mt-4 rounded-xl border border-white/10 bg-[#071725] p-4">
                                    <div className="flex items-end gap-2">
                                        {[34, 48, 42, 68, 54, 85, 66, 98].map((height, index) => <span key={index} style={{ height: `${height}px` }} className={index === 7 ? "flex-1 rounded-t bg-[#D98A16]" : "flex-1 rounded-t bg-white/20"} />)}
                                    </div>
                                    <div className="mt-3 flex justify-between text-[10px] text-slate-500"><span>01</span><span>08</span><span>15</span><span>22</span><span>30</span></div>
                                </div>
                                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                                    <div className="rounded-xl bg-white/5 p-3"><p className="text-[11px] font-bold text-slate-300">{copy.recentOrders}</p><p className="mt-3 text-xs text-[#F6C36E]">{copy.orderNumber} · {copy.orderStatus}</p><p className="mt-2 text-xs text-slate-400">{copy.orderNumberTwo} · {copy.paymentStatus}</p></div>
                                    <div className="rounded-xl bg-[#D98A16] p-3 text-[#0B1F33]"><p className="text-[11px] font-black">{copy.connected}</p><p className="mt-3 text-xs font-bold">Darb Assabil</p><p className="mt-2 text-xs font-bold">Ezone Pay · ERPNext</p></div>
                                </div>
                            </div>
                            <div className="absolute bottom-6 end-6 rounded-xl border border-white/15 bg-[#071725]/95 px-4 py-3 text-xs font-bold text-[#F6C36E] shadow-xl">● {isArabic ? "كل أدواتك في مساحة واحدة" : "Every tool in one workspace"}</div>
                        </div>
                    </div>

                    <div className="mt-20 grid overflow-hidden rounded-[1.65rem] border border-[#0B1F33]/10 bg-[#0B1F33]/10 sm:grid-cols-2 lg:grid-cols-4">
                        {features.map(({ title, description, icon: Icon }, index) => <article key={title} className="group min-h-64 bg-[#F7F5F1] p-7 transition duration-300 hover:bg-white"><span className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#0B1F33]/10 bg-white text-[#D98A16] transition group-hover:bg-[#0B1F33]"><Icon size={21} /></span><p className="mt-8 text-xs font-black text-[#D98A16]">0{index + 1}</p><h3 className="mt-2 text-base font-black">{title}</h3><p className="mt-3 text-sm leading-6 text-slate-600">{description}</p></article>)}
                    </div>
                </div>
            </section>

            <section id="how-it-works" className="scroll-mt-5 border-y border-[#0B1F33]/10 bg-white px-5 py-20 sm:px-8 lg:px-10 lg:py-28"><div className="mx-auto max-w-7xl"><div className="max-w-2xl"><p className="text-xs font-bold uppercase tracking-[0.13em] text-[#D98A16]">{copy.workflowEyebrow}</p><h2 className="mt-4 text-3xl font-black tracking-tight sm:text-4xl">{copy.workflowTitle}</h2></div><div className="mt-12 grid gap-5 md:grid-cols-4">{copy.steps.map(([number, title, description], index) => <article key={number} className="relative border-t-4 border-[#0B1F33] bg-[#FAFAF7] p-6"><span className="text-4xl font-black text-[#D98A16]">{number}</span><h3 className="mt-8 text-lg font-black">{title}</h3><p className="mt-3 text-sm leading-6 text-slate-600">{description}</p>{index < copy.steps.length - 1 && <ArrowRight size={18} className="absolute -end-3 top-10 hidden bg-white text-[#D98A16] rtl:rotate-180 md:block" />}</article>)}</div></div></section>

            <section id="finance" className="scroll-mt-5 bg-[#0B1F33] px-5 py-20 text-white sm:px-8 lg:px-10 lg:py-28"><div className="mx-auto grid max-w-7xl items-center gap-12 lg:grid-cols-[0.87fr_1.13fr]"><div dir={isArabic ? "rtl" : "ltr"} className="text-start"><p className="text-xs font-bold uppercase tracking-[0.13em] text-[#F6C36E]">{copy.financeEyebrow}</p><h2 className="mt-4 text-3xl font-black leading-tight tracking-tight sm:text-4xl">{copy.financeTitle}</h2><p className="mt-5 leading-7 text-slate-300">{copy.financeDescription}</p><ul className="mt-7 space-y-3">{copy.financePoints.map((point) => <li key={point} className="flex items-start gap-3 text-sm leading-6 text-white"><span className="mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#D98A16] text-[#0B1F33]"><Check size={13} strokeWidth={3} /></span>{point}</li>)}</ul></div><div dir={isArabic ? "rtl" : "ltr"} className="border border-white/20 bg-[#102B45] p-5 sm:p-8"><div className="flex items-center justify-between border-b border-white/15 pb-5"><div><p className="text-xs font-bold uppercase tracking-[0.13em] text-[#F6C36E]">ERPNext</p><p className="mt-1 text-lg font-black">{isArabic ? "من عمليات المتجر إلى رؤية مالية" : "From store activity to financial visibility"}</p></div><Landmark className="text-[#D98A16]" size={28} /></div><div className="mt-8 grid gap-3 sm:grid-cols-5">{copy.financeFlow.map((label, index) => <div key={label} className="relative"><div className={`flex min-h-24 items-center justify-center border p-3 text-center text-sm font-bold ${index === 4 ? "border-[#D98A16] bg-[#D98A16] text-[#0B1F33]" : "border-white/20 bg-[#0B1F33] text-white"}`}>{label}</div>{index < 4 && <ArrowRight size={17} className="absolute -end-5 top-1/2 z-10 hidden -translate-y-1/2 bg-[#102B45] text-[#D98A16] rtl:rotate-180 sm:block" />}</div>)}</div><div className="mt-6 grid grid-cols-3 gap-3 border-t border-white/15 pt-5"><FinanceStat value="+18.4%" label={isArabic ? "نمو المبيعات" : "Sales growth"} /><FinanceStat value="34.2%" label={isArabic ? "هامش الربح" : "Profit margin"} /><FinanceStat value="100%" label={isArabic ? "رؤية منظمة" : "Connected view"} /></div></div></div></section>

            <section id="pricing" className="scroll-mt-5 px-5 py-20 sm:px-8 lg:px-10 lg:py-28"><div className="mx-auto grid max-w-7xl overflow-hidden rounded-xl border border-[#0B1F33]/15 bg-white lg:grid-cols-[1.1fr_0.9fr]"><div className="p-8 sm:p-12"><p className="text-xs font-bold uppercase tracking-[0.13em] text-[#D98A16]">{copy.pricingEyebrow}</p><h2 className="mt-4 max-w-xl text-3xl font-black tracking-tight sm:text-4xl">{copy.pricingTitle}</h2><p className="mt-5 max-w-xl leading-7 text-slate-600">{copy.pricingDescription}</p><Link to="/sign-up" className="mt-8 inline-flex min-h-12 items-center gap-2 rounded-lg bg-[#D98A16] px-5 text-sm font-bold text-[#0B1F33] transition hover:bg-[#c77b10]">{copy.pricingCta}<ArrowRight size={17} className="rtl:rotate-180" /></Link></div><div className="bg-[#0B1F33] p-8 text-white sm:p-12"><p className="text-5xl font-black text-[#D98A16]">2</p><p className="mt-1 text-xl font-black">{isArabic ? "شهران مجاناً" : "Months free"}</p><div className="mt-8 space-y-4">{copy.pricingPoints.map((point) => <p key={point} className="flex gap-3 text-sm leading-6 text-slate-200"><span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#D98A16] text-[#0B1F33]"><Check size={13} strokeWidth={3} /></span>{point}</p>)}</div></div></div></section>

            <section className="border-t border-[#0B1F33]/10 bg-white px-5 py-20 sm:px-8 lg:px-10"><div className="mx-auto max-w-4xl"><div className="text-center"><p className="text-xs font-bold uppercase tracking-[0.13em] text-[#D98A16]">{copy.faqEyebrow}</p><h2 className="mt-4 text-3xl font-black tracking-tight sm:text-4xl">{copy.faqTitle}</h2></div><div className="mt-10 space-y-3">{copy.faqs.map(([question, answer]) => <details key={question} className="group border border-[#0B1F33]/15 bg-[#FAFAF7] px-5 py-4"><summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-black"><span>{question}</span><ChevronDown size={18} className="shrink-0 text-[#D98A16] transition group-open:rotate-180" /></summary><p className="mt-3 max-w-3xl text-sm leading-7 text-slate-600">{answer}</p></details>)}</div></div></section>

            <section className="bg-[#0B1F33] px-5 py-20 text-center text-white sm:px-8 lg:px-10"><div className="mx-auto max-w-3xl"><Store className="mx-auto text-[#D98A16]" size={30} /><h2 className="mt-5 text-3xl font-black tracking-tight sm:text-4xl">{copy.finalTitle}</h2><p className="mx-auto mt-4 max-w-xl leading-7 text-slate-300">{copy.finalDescription}</p><Link to="/sign-up" className="mt-8 inline-flex min-h-12 items-center gap-2 rounded-lg bg-[#D98A16] px-5 text-sm font-bold text-[#0B1F33] transition hover:bg-[#F6C36E]">{copy.startFree}<ArrowRight size={17} className="rtl:rotate-180" /></Link><p className="mt-4 text-sm font-medium text-slate-300">{copy.noCard}</p></div></section>

            <footer className="bg-[#071725] px-5 pb-7 pt-14 text-slate-300 sm:px-8 lg:px-10"><div className="mx-auto grid max-w-7xl gap-10 md:grid-cols-[1.3fr_2fr]"><div><div className="flex items-center gap-3"><span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#D98A16] text-lg font-black text-[#0B1F33]">S</span><strong className="text-white">Smart Masar</strong></div><p className="mt-4 max-w-sm text-sm leading-6 text-slate-400">{copy.footerDescription}</p></div><div className="grid grid-cols-3 gap-5">{copy.footerGroups.map(([heading, ...links]) => <div key={heading}><p className="text-sm font-black text-white">{heading}</p><div className="mt-4 space-y-2.5">{links.map((label) => <a key={label} href={label === "Report an issue" || label === "الإبلاغ عن مشكلة" ? "/support" : "#"} className="block text-sm text-slate-400 transition hover:text-[#F6C36E]">{label}</a>)}</div></div>)}</div></div><div className="mx-auto mt-12 max-w-7xl border-t border-white/10 pt-6 text-xs text-slate-500">{copy.copyright}</div></footer>
        </main>
    );
}

function DashboardMetric({ label, value, amber = false }: { label: string; value: string; amber?: boolean }) {
    return <div className="rounded-lg bg-[#EEF3F7] p-3"><p className="text-[10px] font-medium leading-4 text-slate-500">{label}</p><p className={`mt-2 text-xl font-black ${amber ? "text-[#D98A16]" : "text-[#0B1F33]"}`}>{value}</p></div>;
}

function LandingMetric({ label, value, emphasis = false }: { label: string; value: string; emphasis?: boolean }) {
    return <div className={`rounded-xl border p-3 ${emphasis ? "border-[#D98A16]/50 bg-[#D98A16]/10" : "border-white/10 bg-white/5"}`}><p className="text-[10px] leading-4 text-slate-400">{label}</p><p className={`mt-2 text-lg font-black ${emphasis ? "text-[#F6C36E]" : "text-white"}`}>{value}</p></div>;
}

function OrderRow({ order, status }: { order: string; status: string }) {
    return <div className="flex items-center justify-between gap-2"><span className="text-[11px] font-semibold text-slate-200">{order}</span><span className="text-[10px] text-[#F6C36E]">{status}</span></div>;
}

function FinanceStat({ value, label }: { value: string; label: string }) {
    return <div><p className="text-lg font-black text-[#F6C36E]">{value}</p><p className="mt-1 text-[10px] font-medium text-slate-400">{label}</p></div>;
}
