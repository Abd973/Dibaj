-- Starter reference data: the seller edits all of this from the dashboard.
-- Shipping fees start at 0 and are meant to be filled in before launch.

insert into public.store_settings (id) values (1) on conflict (id) do nothing;

insert into public.shipping_rates (governorate, fee, is_enabled) VALUES
    ('القاهرة',        0, TRUE),
    ('الجيزة',         0, TRUE),
    ('الإسكندرية',    0, TRUE),
    ('الدقهلية',       0, TRUE),
    ('البحيرة',        0, TRUE),
    ('الفيوم',         0, TRUE),
    ('الغربية',        0, TRUE),
    ('الإسماعيلية',  0, TRUE),
    ('المنوفية',       0, TRUE),
    ('المنيا',         0, TRUE),
    ('القليوبية',      0, TRUE),
    ('الوادي الجديد', 0, TRUE),
    ('السويس',         0, TRUE),
    ('أسوان',          0, TRUE),
    ('أسيوط',          0, TRUE),
    ('بني سويف',      0, TRUE),
    ('بورسعيد',        0, TRUE),
    ('دمياط',          0, TRUE),
    ('جنوب سيناء',   0, TRUE),
    ('كفر الشيخ',    0, TRUE),
    ('مطروح',          0, TRUE),
    ('الأقصر',         0, TRUE),
    ('قنا',            0, TRUE),
    ('شمال سيناء',   0, TRUE),
    ('سوهاج',          0, TRUE),
    ('البحر الأحمر', 0, TRUE),
    ('الشرقية',        0, TRUE);

-- Delivery cities per governorate, ordered roughly from the biggest outwards.
-- Customers whose city is missing still order by choosing "غير ذلك".
insert into public.cities (governorate, name, sort_order)
SELECT 'القاهرة', c.name, c.ord
FROM unnest(ARRAY[
    'مدينة نصر', 'مصر الجديدة', 'المعادي', 'حلوان', 'المقطم', 'وسط البلد',
    'الزمالك', 'شبرا', 'حدائق القبة', 'الزيتون', 'المطرية', 'عين شمس',
    'الأميرية', 'الشرابية', 'الساحل', 'روض الفرج', 'الزاوية الحمراء',
    'الوايلي', 'الموسكي', 'الأزبكية', 'عابدين', 'الجمالية', 'الدرب الأحمر',
    'الخليفة', 'السيدة زينب', 'مصر القديمة', 'البساتين', 'دار السلام',
    'طرة', 'التبين', '15 مايو', 'القاهرة الجديدة', 'الشروق', 'بدر',
    'العاصمة الإدارية'
]) WITH ORDINALITY AS c(name, ord);

insert into public.cities (governorate, name, sort_order)
SELECT 'الجيزة', c.name, c.ord
FROM unnest(ARRAY[
    'الدقي', 'المهندسين', 'العجوزة', 'الهرم', 'فيصل', 'الطالبية', 'إمبابة',
    'الوراق', 'بولاق الدكرور', '6 أكتوبر', 'الشيخ زايد', 'حدائق الأهرام',
    'منشأة القناطر', 'أوسيم', 'كرداسة', 'أبو النمرس', 'الحوامدية',
    'البدرشين', 'الصف', 'أطفيح', 'العياط', 'الواحات البحرية'
]) WITH ORDINALITY AS c(name, ord);

insert into public.cities (governorate, name, sort_order)
SELECT 'الإسكندرية', c.name, c.ord
FROM unnest(ARRAY[
    'العجمي', 'الهانوفيل', 'البيطاش', 'الدخيلة', 'المكس', 'العامرية',
    'وادي القمر', 'كينج مريوط', 'المنتزه', 'سيدي بشر', 'المندرة', 'العصافرة',
    'المعمورة', 'أبو قير', 'سموحة', 'سيدي جابر', 'سبورتنج', 'كليوباترا',
    'محرم بك', 'الحضرة', 'باكوس', 'كرموز', 'غربال', 'العطارين', 'الجمرك',
    'اللبانة', 'المنشية', 'الشاطبي', 'العوامة', 'الأنفوشي'
]) WITH ORDINALITY AS c(name, ord);

insert into public.cities (governorate, name, sort_order)
SELECT 'الدقهلية', c.name, c.ord
FROM unnest(ARRAY[
    'المنصورة', 'طلخا', 'ميت غمر', 'دكرنس', 'منية النصر', 'أجا', 'شربين',
    'بلقاس', 'تمي الأمديد', 'الجمالية', 'بني عبيد', 'المنزلة', 'ميت سلسيل',
    'نبروه', 'السنبلاوين', 'محلة دمنة', 'جمصة'
]) WITH ORDINALITY AS c(name, ord);

insert into public.cities (governorate, name, sort_order)
SELECT 'البحيرة', c.name, c.ord
FROM unnest(ARRAY[
    'دمنهور', 'كفر الدوار', 'رشيد', 'إيتاي البارود', 'أبو المطامير',
    'حوش عيسى', 'الدلنجات', 'المحمودية', 'الرحمانية', 'شبراخيت', 'إدكو',
    'أبو حمص', 'كوم حمادة', 'بدر', 'وادي النطرون', 'النوبارية'
]) WITH ORDINALITY AS c(name, ord);

insert into public.cities (governorate, name, sort_order)
SELECT 'الفيوم', c.name, c.ord
FROM unnest(ARRAY[
    'الفيوم', 'سنورس', 'طامية', 'إطسا', 'أبشواي', 'يوسف الصديق'
]) WITH ORDINALITY AS c(name, ord);

insert into public.cities (governorate, name, sort_order)
SELECT 'الغربية', c.name, c.ord
FROM unnest(ARRAY[
    'طنطا', 'المحلة الكبرى', 'كفر الزيات', 'زفتى', 'السنطة', 'بسيون',
    'قطور', 'سمنود'
]) WITH ORDINALITY AS c(name, ord);

insert into public.cities (governorate, name, sort_order)
SELECT 'الإسماعيلية', c.name, c.ord
FROM unnest(ARRAY[
    'الإسماعيلية', 'فايد', 'القنطرة شرق', 'القنطرة غرب', 'أبو صوير',
    'التل الكبير', 'القصاصين'
]) WITH ORDINALITY AS c(name, ord);

insert into public.cities (governorate, name, sort_order)
SELECT 'المنوفية', c.name, c.ord
FROM unnest(ARRAY[
    'شبين الكوم', 'منوف', 'السادات', 'أشمون', 'الباجور', 'قويسنا',
    'بركة السبع', 'تلا', 'الشهداء'
]) WITH ORDINALITY AS c(name, ord);

insert into public.cities (governorate, name, sort_order)
SELECT 'المنيا', c.name, c.ord
FROM unnest(ARRAY[
    'المنيا', 'ملوي', 'سمالوط', 'مطاي', 'بني مزار', 'دير مواس', 'مغاغة',
    'أبو قرقاص', 'العدوة', 'المنيا الجديدة'
]) WITH ORDINALITY AS c(name, ord);

insert into public.cities (governorate, name, sort_order)
SELECT 'القليوبية', c.name, c.ord
FROM unnest(ARRAY[
    'بنها', 'شبرا الخيمة', 'القناطر الخيرية', 'قليوب', 'الخانكة', 'كفر شكر',
    'طوخ', 'شبين القناطر', 'العبور'
]) WITH ORDINALITY AS c(name, ord);

insert into public.cities (governorate, name, sort_order)
SELECT 'الوادي الجديد', c.name, c.ord
FROM unnest(ARRAY[
    'الخارجة', 'الداخلة', 'الفرافرة', 'باريس', 'بلاط'
]) WITH ORDINALITY AS c(name, ord);

insert into public.cities (governorate, name, sort_order)
SELECT 'السويس', c.name, c.ord
FROM unnest(ARRAY[
    'السويس', 'الأربعين', 'عتاقة', 'فيصل', 'الجناين'
]) WITH ORDINALITY AS c(name, ord);

insert into public.cities (governorate, name, sort_order)
SELECT 'أسوان', c.name, c.ord
FROM unnest(ARRAY[
    'أسوان', 'كوم أمبو', 'دراو', 'إدفو', 'نصر النوبة', 'أبو سمبل',
    'أسوان الجديدة'
]) WITH ORDINALITY AS c(name, ord);

insert into public.cities (governorate, name, sort_order)
SELECT 'أسيوط', c.name, c.ord
FROM unnest(ARRAY[
    'أسيوط', 'ديروط', 'منفلوط', 'أبنوب', 'أبو تيج', 'البداري', 'ساحل سليم',
    'الغنايم', 'صدفا', 'أسيوط الجديدة'
]) WITH ORDINALITY AS c(name, ord);

insert into public.cities (governorate, name, sort_order)
SELECT 'بني سويف', c.name, c.ord
FROM unnest(ARRAY[
    'بني سويف', 'الواسطي', 'ناصر', 'إهناسيا', 'ببا', 'سمسطا', 'الفشن',
    'بني سويف الجديدة'
]) WITH ORDINALITY AS c(name, ord);

insert into public.cities (governorate, name, sort_order)
SELECT 'بورسعيد', c.name, c.ord
FROM unnest(ARRAY[
    'حي الشرق', 'حي المناخ', 'حي الزهور', 'حي الجنوب', 'حي العرب', 'حي غرب',
    'بورفؤاد'
]) WITH ORDINALITY AS c(name, ord);

insert into public.cities (governorate, name, sort_order)
SELECT 'دمياط', c.name, c.ord
FROM unnest(ARRAY[
    'دمياط', 'دمياط الجديدة', 'رأس البر', 'فارسكور', 'كفر سعد', 'الزرقا',
    'السرو', 'كفر البطيخ', 'ميت أبو غالب'
]) WITH ORDINALITY AS c(name, ord);

insert into public.cities (governorate, name, sort_order)
SELECT 'جنوب سيناء', c.name, c.ord
FROM unnest(ARRAY[
    'الطور', 'شرم الشيخ', 'دهب', 'نويبع', 'أبو رديس', 'أبو زنيمة', 'رأس سدر',
    'سانت كاترين'
]) WITH ORDINALITY AS c(name, ord);

insert into public.cities (governorate, name, sort_order)
SELECT 'كفر الشيخ', c.name, c.ord
FROM unnest(ARRAY[
    'كفر الشيخ', 'دسوق', 'فوه', 'مطوبس', 'بلطيم', 'الرياض', 'قلين',
    'الحامول', 'برج البرلس'
]) WITH ORDINALITY AS c(name, ord);

insert into public.cities (governorate, name, sort_order)
SELECT 'مطروح', c.name, c.ord
FROM unnest(ARRAY[
    'مرسى مطروح', 'الحمام', 'العلمين', 'سيدي براني', 'السلوم', 'الضبعة',
    'النجيلة', 'سيوة', 'سيدي عبد الرحمن'
]) WITH ORDINALITY AS c(name, ord);

insert into public.cities (governorate, name, sort_order)
SELECT 'الأقصر', c.name, c.ord
FROM unnest(ARRAY[
    'الأقصر', 'البياضية', 'إسنا', 'أرمنت', 'الطود', 'القرنة'
]) WITH ORDINALITY AS c(name, ord);

insert into public.cities (governorate, name, sort_order)
SELECT 'قنا', c.name, c.ord
FROM unnest(ARRAY[
    'قنا', 'نجع حمادي', 'قفط', 'دشنا', 'فرشوط', 'أبو تشت', 'الوقف',
    'قنا الجديدة'
]) WITH ORDINALITY AS c(name, ord);

insert into public.cities (governorate, name, sort_order)
SELECT 'شمال سيناء', c.name, c.ord
FROM unnest(ARRAY[
    'العريش', 'الشيخ زويد', 'رفح', 'بئر العبد', 'الحسنة', 'نخل'
]) WITH ORDINALITY AS c(name, ord);

insert into public.cities (governorate, name, sort_order)
SELECT 'سوهاج', c.name, c.ord
FROM unnest(ARRAY[
    'سوهاج', 'أخميم', 'جرجا', 'طهطا', 'طما', 'المراغة', 'المنشأة',
    'البلينا', 'دار السلام', 'جهينة', 'ساقلته', 'سوهاج الجديدة'
]) WITH ORDINALITY AS c(name, ord);

insert into public.cities (governorate, name, sort_order)
SELECT 'البحر الأحمر', c.name, c.ord
FROM unnest(ARRAY[
    'الغردقة', 'سفاجا', 'القصير', 'مرسى علم', 'رأس غارب', 'شلاتين', 'حلايب',
    'أبو رماد'
]) WITH ORDINALITY AS c(name, ord);

insert into public.cities (governorate, name, sort_order)
SELECT 'الشرقية', c.name, c.ord
FROM unnest(ARRAY[
    'الزقازيق', 'العاشر من رمضان', 'بلبيس', 'منيا القمح', 'أبو حماد', 'فاقوس',
    'كفر صقر', 'ديرب نجم', 'ههيا', 'أبو كبير', 'أولاد صقر', 'الإبراهيمية',
    'مشتول السوق', 'القرين', 'صان الحجر', 'الحسينية'
]) WITH ORDINALITY AS c(name, ord);
