import {
    ArrowRight,
    BarChart3,
    Check,
    Globe2,
    Mail,
    Package,
    ShieldCheck,
    Store,
    Truck,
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

const featureIcons = [BarChart3, Package, Truck];

export default function LandingPage() {
    const { locale } = useI18n();
    const isArabic = locale === "ar";

    const copy = isArabic ? {
        brandLine: "المسار الذكي لتجارتك",
        nav: ["المزايا", "كيف تعمل", "التكاملات"],
        signIn: "تسجيل الدخول",
        startFree: "ابدأ مجاناً",
        heroEyebrow: "نظام تشغيل متكامل للمتاجر الإلكترونية",
        heroLead: "ابنِ متجرك.",
        heroAccent: "وشغّل تجارتك بوضوح.",
        heroDescription: "من واجهة المتجر إلى المنتجات والطلبات والشحن والمدفوعات، يمنحك SmartMasar مساحة عمل واحدة لإدارة عملياتك اليومية بثقة.",
        explore: "استكشف المنصة",
        trust: [
            ["شهران مجاناً", "ابدأ من دون بطاقة"],
            ["إعداد منظم", "خطوات واضحة للانطلاق"],
            ["دعم محلي", "لعملك وعملائك"],
        ],
        connectionLabel: "مصمم لعمليات التجارة المتصلة",
        connectionCopy: "إدارة المتجر، الدفع، الشحن، والمالية في سير عمل واحد",
        featuresEyebrow: "أدوات عملية، مترابطة",
        featuresTitle: "كل ما تحتاجه لتبيع وتُشغّل وتنمو.",
        features: [
            ["رؤية فورية للأداء", "تابع الإيرادات والطلبات والمخزون والإشعارات التي تحتاج انتباهك من لوحة واحدة."],
            ["إدارة الطلبات بوضوح", "انتقل بالطلب من الشراء إلى التأكيد والتسليم مع حالات واضحة لكل خطوة."],
            ["شحن ودفع متصلان", "اربط الخدمات التي تحتاجها، وابقَ على اطلاع بسير كل عملية من المنصة."],
        ],
        valueEyebrow: "التجارة تعمل كمنظومة واحدة",
        valueTitle: "ركّز على البيع. ودع العمليات تكون منظمة.",
        valueDescription: "SmartMasar يربط الأدوات اليومية التي يعتمد عليها متجرك حتى لا تضطر إلى التنقل بين ملفات ومحادثات وأنظمة متفرقة.",
        valuePoints: [
            "واجهة متجر جاهزة تعكس علامتك التجارية",
            "كتالوج ومخزون وطلبات في مكان واحد",
            "تكاملات محلية تساعدك على التنفيذ بثبات",
        ],
        valueCta: "ابدأ بناء متجرك",
        mockupKicker: "ملخص اليوم",
        mockupRevenue: "إيرادات اليوم",
        mockupOrders: "طلبات جديدة",
        mockupStock: "تنبيهات المخزون",
        mockupStatus: "كل العمليات متصلة",
        testimonialEyebrow: "نماذج توضيحية لتجربة التاجر",
        testimonialTitle: "مصمم ليجعل يوم التاجر أوضح.",
        testimonials: [
            ["سارة علي", "متجر أزياء", "أصبح عندي مكان واحد أراجع منه المنتجات والطلبات بدل أن تتوزع بين أكثر من أداة."],
            ["محمود مفتاح", "متجر إلكترونيات", "تسلسل حالة الطلب واضح لفريقي، وهذا جعل متابعة العملاء أسرع بكثير."],
            ["ريم الزوي", "منتجات رقمية", "تجهيز المتجر وإدارة المنتجات بسيطان، وأصبحت أرى ما يحتاجه المتجر فوراً."],
        ],
        contact: [
            ["تواصل مع الدعم", "support@smartmasar.net"],
            ["زر موقعنا", "smartmasar.net"],
            ["ابدأ بلا التزام", "شهران مجاناً"],
        ],
        ctaTitle: "شغّل متجرك من مكان واحد.",
        ctaDescription: "أنشئ حسابك، جهّز متجرك، وابدأ تجربة SmartMasar المجانية لمدة شهرين.",
        footer: "© SmartMasar. جميع الحقوق محفوظة.",
    } : {
        brandLine: "The smarter path for commerce",
        nav: ["Features", "How it works", "Integrations"],
        signIn: "Sign in",
        startFree: "Start free",
        heroEyebrow: "The connected operating system for online stores",
        heroLead: "Build your store.",
        heroAccent: "Run commerce with clarity.",
        heroDescription: "From storefront to products, orders, shipping, and payments, SmartMasar gives you one workspace to run daily operations with confidence.",
        explore: "Explore the platform",
        trust: [
            ["2 months free", "Start with no card"],
            ["Structured setup", "Clear steps to launch"],
            ["Local support", "For your business and customers"],
        ],
        connectionLabel: "Built for connected commerce operations",
        connectionCopy: "Store management, payments, shipping, and finance in one operational flow",
        featuresEyebrow: "Practical tools that work together",
        featuresTitle: "Everything you need to sell, operate, and grow.",
        features: [
            ["Live performance visibility", "Track revenue, orders, inventory, and the notifications that need attention from one dashboard."],
            ["Clear order management", "Move an order from purchase to confirmation and delivery with a visible state at every step."],
            ["Connected shipping and payments", "Connect the services you need and keep every operation visible from one platform."],
        ],
        valueEyebrow: "Commerce works better as one system",
        valueTitle: "Focus on selling. Keep operations organized.",
        valueDescription: "SmartMasar connects the daily tools your store depends on, so you do not have to jump between files, conversations, and disconnected systems.",
        valuePoints: [
            "A ready storefront that reflects your brand",
            "Catalog, inventory, and orders in one place",
            "Local integrations that help you execute reliably",
        ],
        valueCta: "Start building your store",
        mockupKicker: "Today at a glance",
        mockupRevenue: "Revenue today",
        mockupOrders: "New orders",
        mockupStock: "Stock alerts",
        mockupStatus: "All operations connected",
        testimonialEyebrow: "Illustrative merchant feedback",
        testimonialTitle: "Built to make a merchant’s day clearer.",
        testimonials: [
            ["Sara Ali", "Fashion store", "I finally have one place to review products and orders instead of jumping between separate tools."],
            ["Mahmoud Muftah", "Electronics store", "The order flow is clear for my team, which has made customer follow-up much faster."],
            ["Reem Alzwei", "Digital products", "Setting up the store and managing products feels simple, and I can see what needs attention right away."],
        ],
        contact: [
            ["Contact support", "support@smartmasar.net"],
            ["Visit our website", "smartmasar.net"],
            ["Start with no commitment", "2 months free"],
        ],
        ctaTitle: "Run your store from one place.",
        ctaDescription: "Create your account, set up your store, and start your two-month SmartMasar trial.",
        footer: "© SmartMasar. All rights reserved.",
    };
    const features: Feature[] = copy.features.map(([title, description], index) => ({
        title,
        description,
        icon: featureIcons[index],
    }));

    return (
        <main className="min-h-screen overflow-hidden bg-[#F7F5F1] text-[#0B1F33]">
            <header className="sticky top-0 z-50 border-b border-[#0B1F33]/10 bg-[#F7F5F1]/95 backdrop-blur">
                <div className="mx-auto flex h-[78px] max-w-7xl items-center justify-between px-5 sm:px-8">
                    <Link to="/" className="flex items-center gap-3" aria-label="SmartMasar home">
                        <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#0B1F33] text-lg font-black text-[#D98A16] shadow-[4px_4px_0_#D98A16]">S</span>
                        <span className="text-start">
                            <strong className="block text-base tracking-tight">SmartMasar</strong>
                            <span className="block text-[11px] font-medium text-slate-500">{copy.brandLine}</span>
                        </span>
                    </Link>
                    <nav className="hidden items-center gap-8 text-sm font-bold text-slate-600 lg:flex">
                        {copy.nav.map((label, index) => <a key={label} href={["#features", "#value", "#integrations"][index]} className="transition hover:text-[#D98A16]">{label}</a>)}
                    </nav>
                    <div className="flex items-center gap-2 sm:gap-3">
                        <LanguageSwitcher className="!h-10 !rounded-lg !border-[#0B1F33]/20 !bg-white !px-3 !text-[#0B1F33] !shadow-none hover:!border-[#D98A16] hover:!bg-[#FFF8EA] hover:!text-[#0B1F33]" />
                        <Link to="/sign-in" className="hidden px-2 py-2 text-sm font-bold text-[#0B1F33] sm:inline-flex">{copy.signIn}</Link>
                        <Link to="/sign-up" className="inline-flex min-h-10 items-center rounded-xl bg-[#D98A16] px-3 text-sm font-black text-[#0B1F33] transition hover:-translate-y-0.5 hover:bg-[#c77b10] sm:px-4">{copy.startFree}</Link>
                    </div>
                </div>
            </header>

            <section className="relative isolate overflow-hidden bg-[#071725]">
                <div aria-hidden="true" className="absolute -start-52 -top-40 h-[36rem] w-[36rem] rounded-full bg-[#D98A16]/20 blur-[120px]" />
                <div aria-hidden="true" className="absolute -end-40 bottom-0 h-[28rem] w-[28rem] rounded-full bg-[#24506f]/60 blur-[100px]" />
                <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-5 py-16 sm:px-8 lg:grid-cols-[0.92fr_1.08fr] lg:py-24">
                    <div dir={isArabic ? "rtl" : "ltr"} className="max-w-xl text-start">
                        <p className="inline-flex items-center gap-2 rounded-full border border-[#F6C36E]/35 bg-white/5 px-3 py-1.5 text-xs font-bold text-[#F6C36E]"><Store size={14} />{copy.heroEyebrow}</p>
                        <h1 className="mt-6 text-4xl font-black leading-[1.03] tracking-[-0.05em] text-white sm:text-5xl xl:text-7xl">
                            <span className="block">{copy.heroLead}</span>
                            <span className="block text-[#F6C36E]">{copy.heroAccent}</span>
                        </h1>
                        <p className="mt-6 max-w-xl text-base leading-8 text-slate-300 sm:text-lg">{copy.heroDescription}</p>
                        <div className="mt-8 flex flex-wrap gap-3">
                            <Link to="/sign-up" className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-[#D98A16] px-5 text-sm font-black text-[#0B1F33] shadow-[0_16px_32px_rgba(217,138,22,0.25)] transition hover:-translate-y-0.5 hover:bg-[#F6C36E]">{copy.startFree}<ArrowRight size={17} className="rtl:rotate-180" /></Link>
                            <a href="#features" className="inline-flex min-h-12 items-center gap-2 rounded-xl border border-white/25 px-5 text-sm font-bold text-white transition hover:border-[#F6C36E] hover:bg-white/5">{copy.explore}<ArrowRight size={17} className="rtl:rotate-180" /></a>
                        </div>
                        <div className="mt-10 grid grid-cols-3 gap-3 border-t border-white/15 pt-6">
                            {copy.trust.map(([title, description]) => <div key={title}><ShieldCheck size={16} className="text-[#F6C36E]" /><p className="mt-2 text-xs font-black text-white">{title}</p><p className="mt-1 text-[11px] leading-4 text-slate-400">{description}</p></div>)}
                        </div>
                    </div>

                    <DashboardMockup isArabic={isArabic} copy={copy} />
                </div>
            </section>

            <section id="integrations" className="border-b border-[#0B1F33]/10 bg-white px-5 py-7 sm:px-8">
                <div className="mx-auto flex max-w-7xl flex-col items-center justify-center gap-5 text-center sm:flex-row sm:gap-10">
                    <p className="text-xs font-black uppercase tracking-[0.12em] text-slate-500">{copy.connectionLabel}</p>
                    <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-base font-black text-[#0B1F33]/65 sm:text-lg">
                        <span>Darb Assabil</span><span className="text-[#D98A16]">Ezone Pay</span><span>ERPNext</span>
                    </div>
                    <p className="hidden text-xs text-slate-500 lg:block">{copy.connectionCopy}</p>
                </div>
            </section>

            <section id="features" className="scroll-mt-24 px-5 py-24 sm:px-8 lg:py-32">
                <div className="mx-auto max-w-6xl text-center">
                    <p className="text-xs font-black uppercase tracking-[0.15em] text-[#D98A16]">{copy.featuresEyebrow}</p>
                    <h2 className="mx-auto mt-5 max-w-3xl text-3xl font-black leading-tight tracking-[-0.04em] sm:text-5xl">{copy.featuresTitle}</h2>
                    <div className="mt-14 grid gap-5 md:grid-cols-3">
                        {features.map(({ title, description, icon: Icon }, index) => <article key={title} className={index === 1 ? "relative overflow-hidden rounded-[1.65rem] bg-[#D98A16] p-8 text-start text-[#0B1F33] shadow-[0_18px_40px_rgba(217,138,22,0.28)]" : "rounded-[1.65rem] border border-[#0B1F33]/10 bg-white p-8 text-start transition hover:-translate-y-1 hover:shadow-xl"}>
                            <span className={index === 1 ? "flex h-12 w-12 items-center justify-center rounded-xl bg-[#0B1F33] text-[#D98A16]" : "flex h-12 w-12 items-center justify-center rounded-xl bg-[#FFF8EA] text-[#D98A16]"}><Icon size={23} /></span>
                            <p className={index === 1 ? "mt-8 text-xs font-black uppercase tracking-[0.13em] text-[#0B1F33]/65" : "mt-8 text-xs font-black uppercase tracking-[0.13em] text-[#D98A16]"}>0{index + 1}</p>
                            <h3 className="mt-2 text-xl font-black tracking-tight">{title}</h3>
                            <p className={index === 1 ? "mt-4 leading-7 text-[#0B1F33]/80" : "mt-4 leading-7 text-slate-600"}>{description}</p>
                            {index === 1 && <div aria-hidden="true" className="absolute -bottom-20 -end-16 h-48 w-48 rounded-full border-[28px] border-[#F6C36E]/70" />}
                        </article>)}
                    </div>
                </div>
            </section>

            <section id="value" className="scroll-mt-24 bg-white px-5 py-24 sm:px-8 lg:py-32">
                <div className="mx-auto grid max-w-7xl items-center gap-14 lg:grid-cols-[0.9fr_1.1fr]">
                    <div dir={isArabic ? "rtl" : "ltr"} className="max-w-xl text-start">
                        <p className="text-xs font-black uppercase tracking-[0.15em] text-[#D98A16]">{copy.valueEyebrow}</p>
                        <h2 className="mt-5 text-3xl font-black leading-tight tracking-[-0.04em] sm:text-5xl">{copy.valueTitle}</h2>
                        <p className="mt-6 leading-8 text-slate-600">{copy.valueDescription}</p>
                        <ul className="mt-8 space-y-4">
                            {copy.valuePoints.map((point) => <li key={point} className="flex items-start gap-3 text-sm font-semibold leading-6 text-[#0B1F33]"><span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-[#D98A16] text-[#0B1F33]"><Check size={13} strokeWidth={3} /></span>{point}</li>)}
                        </ul>
                        <Link to="/sign-up" className="mt-9 inline-flex min-h-12 items-center gap-2 rounded-xl bg-[#0B1F33] px-5 text-sm font-black text-white transition hover:-translate-y-0.5 hover:bg-[#102B45]">{copy.valueCta}<ArrowRight size={17} className="rtl:rotate-180" /></Link>
                    </div>
                    <ValueMockup copy={copy} />
                </div>
            </section>

            <section className="px-5 py-24 sm:px-8 lg:py-32">
                <div className="mx-auto max-w-6xl text-center">
                    <p className="text-xs font-black uppercase tracking-[0.15em] text-[#D98A16]">{copy.testimonialEyebrow}</p>
                    <h2 className="mx-auto mt-5 max-w-2xl text-3xl font-black leading-tight tracking-[-0.04em] sm:text-5xl">{copy.testimonialTitle}</h2>
                    <div className="mt-14 grid gap-5 md:grid-cols-3">
                        {copy.testimonials.map(([name, role, quote]) => <article key={name} dir={isArabic ? "rtl" : "ltr"} className="rounded-2xl border border-[#0B1F33]/10 bg-white p-6 text-start shadow-sm">
                            <div className="flex items-center gap-3">
                                <span className="grid h-11 w-11 place-items-center rounded-full bg-[#0B1F33] text-sm font-black text-[#F6C36E]">{name.slice(0, 1)}</span>
                                <div><p className="text-sm font-black">{name}</p><p className="mt-0.5 text-xs text-slate-500">{role}</p></div>
                            </div>
                            <p className="mt-5 text-[#D98A16]">★★★★★</p>
                            <p className="mt-4 text-sm leading-7 text-slate-600">“{quote}”</p>
                        </article>)}
                    </div>
                </div>
            </section>

            <section className="bg-[#071725] px-5 py-7 text-white sm:px-8">
                <div className="mx-auto grid max-w-7xl gap-5 sm:grid-cols-3 sm:divide-x sm:divide-white/15 rtl:sm:divide-x-reverse">
                    {copy.contact.map(([label, value], index) => <div key={label} className="flex items-center justify-center gap-3 px-4 py-3 text-center sm:justify-start sm:text-start">
                        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#D98A16] text-[#0B1F33]">{index === 0 ? <Mail size={19} /> : index === 1 ? <Globe2 size={19} /> : <Store size={19} />}</span>
                        <div><p className="text-[11px] font-black uppercase tracking-[0.1em] text-slate-400">{label}</p><p className="mt-1 text-sm font-black text-white">{value}</p></div>
                    </div>)}
                </div>
            </section>

            <section className="bg-[#D98A16] px-5 py-20 text-center text-[#0B1F33] sm:px-8 lg:py-24">
                <div className="mx-auto max-w-3xl">
                    <Store className="mx-auto" size={30} />
                    <h2 className="mt-5 text-3xl font-black tracking-[-0.04em] sm:text-5xl">{copy.ctaTitle}</h2>
                    <p className="mx-auto mt-4 max-w-xl leading-7 text-[#0B1F33]/80">{copy.ctaDescription}</p>
                    <Link to="/sign-up" className="mt-8 inline-flex min-h-12 items-center gap-2 rounded-xl bg-[#0B1F33] px-6 text-sm font-black text-white shadow-xl transition hover:-translate-y-0.5 hover:bg-[#102B45]">{copy.startFree}<ArrowRight size={17} className="rtl:rotate-180" /></Link>
                </div>
            </section>

            <footer className="bg-[#071725] px-5 py-8 text-center text-xs text-slate-500 sm:px-8">{copy.footer}</footer>
        </main>
    );
}

function DashboardMockup({ isArabic, copy }: { isArabic: boolean; copy: { mockupKicker: string; mockupRevenue: string; mockupOrders: string; mockupStock: string; mockupStatus: string } }) {
    return (
        <div dir={isArabic ? "rtl" : "ltr"} className="relative rounded-[1.8rem] border border-white/15 bg-[#102B45]/85 p-2 shadow-[0_32px_80px_rgba(0,0,0,0.35)] sm:p-4">
            <span className="absolute -top-4 -end-3 hidden rounded-full bg-[#D98A16] px-3 py-2 text-xs font-black text-[#0B1F33] shadow-lg sm:block">+18.4% {isArabic ? "نمو المبيعات" : "sales growth"}</span>
            <div className="rounded-[1.15rem] bg-[#F7F5F1] p-4 sm:p-6">
                <div className="flex items-center justify-between border-b border-[#0B1F33]/15 pb-4">
                    <div className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full bg-[#D98A16]" /><span className="h-2.5 w-2.5 rounded-full bg-[#0B1F33]/25" /><span className="h-2.5 w-2.5 rounded-full bg-[#0B1F33]/25" /></div>
                    <span className="rounded-full border border-[#0B1F33]/15 px-3 py-1 text-[10px] font-black">{copy.mockupKicker}</span>
                </div>
                <div className="mt-5 grid gap-4 sm:grid-cols-[1.1fr_0.9fr]">
                    <div className="rounded-xl bg-white p-4">
                        <p className="text-xs font-bold text-slate-500">{copy.mockupRevenue}</p>
                        <p className="mt-2 text-2xl font-black">18,960 <span className="text-sm text-slate-500">د.ل</span></p>
                        <div className="mt-5 flex h-28 items-end gap-2 border-b border-[#0B1F33]/10 pb-1">
                            {[36, 52, 44, 70, 60, 91, 77, 100].map((height, index) => <span key={index} style={{ height }} className={index === 7 ? "flex-1 rounded-t bg-[#D98A16]" : "flex-1 rounded-t bg-[#0B1F33]/20"} />)}
                        </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                        <SmallMetric label={copy.mockupOrders} value="14" />
                        <SmallMetric label={copy.mockupStock} value="3" amber />
                        <div className="col-span-2 rounded-xl bg-[#0B1F33] p-4 text-white"><p className="text-xs font-bold text-slate-300">{copy.mockupStatus}</p><p className="mt-3 text-xs font-bold text-[#F6C36E]">Darb Assabil · Ezone Pay · ERPNext</p></div>
                    </div>
                </div>
            </div>
        </div>
    );
}

function ValueMockup({ copy }: { copy: { mockupKicker: string; mockupRevenue: string; mockupOrders: string; mockupStock: string } }) {
    return (
        <div className="relative min-h-[28rem] overflow-hidden rounded-[2rem] bg-[#0B1F33] p-6 shadow-[20px_20px_0_rgba(217,138,22,0.22)] sm:p-9">
            <div aria-hidden="true" className="absolute -end-20 -top-20 h-64 w-64 rounded-full border-[32px] border-[#D98A16]/30" />
            <div aria-hidden="true" className="absolute -bottom-24 -start-16 h-64 w-64 rounded-full bg-[#24506f] blur-3xl" />
            <div className="relative rounded-2xl border border-white/15 bg-[#102B45] p-5 shadow-2xl">
                <div className="flex items-center justify-between border-b border-white/10 pb-4"><span className="text-xs font-black text-[#F6C36E]">{copy.mockupKicker}</span><span className="h-8 w-8 rounded-lg bg-[#D98A16]" /></div>
                <div className="mt-6 grid grid-cols-3 gap-3"><DarkMetric label={copy.mockupRevenue} value="18.9K" /><DarkMetric label={copy.mockupOrders} value="14" /><DarkMetric label={copy.mockupStock} value="3" /></div>
                <div className="mt-5 rounded-xl bg-[#071725] p-4"><div className="flex h-28 items-end gap-2">{[32, 46, 58, 49, 72, 66, 87, 100].map((height, index) => <span key={index} style={{ height }} className={index === 7 ? "flex-1 rounded-t bg-[#D98A16]" : "flex-1 rounded-t bg-white/20"} />)}</div></div>
            </div>
            <div className="absolute -bottom-1 end-6 rounded-xl bg-[#D98A16] px-5 py-4 text-[#0B1F33] shadow-xl"><p className="text-[11px] font-black uppercase tracking-[0.12em]">SmartMasar</p><p className="mt-1 text-lg font-black">+18.4%</p></div>
        </div>
    );
}

function SmallMetric({ label, value, amber = false }: { label: string; value: string; amber?: boolean }) {
    return <div className={amber ? "rounded-xl bg-[#FFF8EA] p-3" : "rounded-xl bg-[#EEF3F7] p-3"}><p className="text-[10px] leading-4 text-slate-500">{label}</p><p className={amber ? "mt-2 text-xl font-black text-[#D98A16]" : "mt-2 text-xl font-black"}>{value}</p></div>;
}

function DarkMetric({ label, value }: { label: string; value: string }) {
    return <div className="rounded-xl border border-white/10 bg-white/5 p-3"><p className="text-[10px] text-slate-400">{label}</p><p className="mt-2 text-lg font-black text-white">{value}</p></div>;
}
