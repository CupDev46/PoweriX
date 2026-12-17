import type { Language } from '../types/catalog.ts';

export const TRANSLATIONS: Record<
  Language,
  {
    dir: 'ltr' | 'rtl';
    nav: {
      home: string;
      explore: string;
      companies: string;
      categories: string;
      compare: string;
      favorites: string;
      about: string;
      admin: string;
      signIn: string;
      signOut: string;
    };
    hero: {
      headline: string;
      description: string;
      searchPlaceholder: string;
      searchBtn: string;
      clearBtn: string;
      popularCategories: string;
      popularSearches: string;
      recentSearches: string;
    };
    home: {
      featuredManufacturers: string;
      featuredManufacturersDesc: string;
      viewAllManufacturers: string;
      viewProducts: string;
      officialWebsite: string;
      indexedProducts: string;
      recentVerifiedComponents: string;
      exploreAll: string;
    };
    search: {
      title: string;
      filters: string;
      manufacturers: string;
      categories: string;
      technicalSpecs: string;
      availabilityAndDocs: string;
      selectAll: string;
      clearAll: string;
      datasheetAvailable: string;
      officialPageAvailable: string;
      recentlyUpdated: string;
      sortBy: string;
      sortRelevance: string;
      sortAlphabetical: string;
      sortRecent: string;
      resultsCount: string;
      noResultsTitle: string;
      noResultsDesc: string;
      resetFilters: string;
      addToCompare: string;
      inCompare: string;
      saveFavorite: string;
      savedFavorite: string;
      viewOfficialPage: string;
      downloadDatasheet: string;
      partNumber: string;
      modelNumber: string;
      lastUpdated: string;
    };
    product: {
      specifications: string;
      documentation: string;
      sourceInfo: string;
      alternatives: string;
      relatedProducts: string;
      viewOfficialPage: string;
      downloadDatasheet: string;
      noDatasheet: string;
      backToSearch: string;
    };
    compare: {
      title: string;
      subtitle: string;
      emptyTitle: string;
      emptyDesc: string;
      browseProducts: string;
      highlightDifferences: string;
      remove: string;
      addSlot: string;
    };
    favorites: {
      title: string;
      subtitle: string;
      emptyTitle: string;
      emptyDesc: string;
      signInHint: string;
    };
    footer: {
      tagline: string;
      rights: string;
    };
  }
> = {
  en: {
    dir: 'ltr',
    nav: {
      home: 'Home',
      explore: 'Explore',
      companies: 'Companies',
      categories: 'Categories',
      compare: 'Compare',
      favorites: 'Favorites',
      about: 'About',
      admin: 'Admin',
      signIn: 'Sign in',
      signOut: 'Sign out',
    },
    hero: {
      headline: 'POWER THE FUTURE. FIND EVERY COMPONENT.',
      description:
        "Discover electronic components, industrial equipment, and electrical products from the world's leading manufacturers — all in one place.",
      searchPlaceholder: 'Search components, models, part numbers, or manufacturers...',
      searchBtn: 'Search',
      clearBtn: 'Clear',
      popularCategories: 'Popular Categories',
      popularSearches: 'Popular Searches',
      recentSearches: 'Recent Searches',
    },
    home: {
      featuredManufacturers: 'Featured Manufacturers',
      featuredManufacturersDesc:
        'Explore verified industrial automation, switchgear, power electronics, and semiconductor brands indexed on POWERIX.',
      viewAllManufacturers: 'All Manufacturers',
      viewProducts: 'View Products',
      officialWebsite: 'Official Website',
      indexedProducts: 'indexed products',
      recentVerifiedComponents: 'Indexed Components Spotlight',
      exploreAll: 'Explore Full Catalog',
    },
    search: {
      title: 'Component Search Engine',
      filters: 'Filters',
      manufacturers: 'Manufacturers',
      categories: 'Categories',
      technicalSpecs: 'Technical Specifications',
      availabilityAndDocs: 'Source & Documentation',
      selectAll: 'Select all',
      clearAll: 'Clear all',
      datasheetAvailable: 'Datasheet available',
      officialPageAvailable: 'Official product page',
      recentlyUpdated: 'Recently updated',
      sortBy: 'Sort by',
      sortRelevance: 'Most relevant',
      sortAlphabetical: 'Alphabetical',
      sortRecent: 'Recently updated',
      resultsCount: 'components found',
      noResultsTitle: 'No matching components found',
      noResultsDesc:
        'Try adjusting your model number, removing manufacturer filters, or searching by category.',
      resetFilters: 'Reset all filters',
      addToCompare: 'Compare',
      inCompare: 'In Compare',
      saveFavorite: 'Save',
      savedFavorite: 'Saved',
      viewOfficialPage: 'Official Page',
      downloadDatasheet: 'Datasheet',
      partNumber: 'Part No.',
      modelNumber: 'Model',
      lastUpdated: 'Updated',
    },
    product: {
      specifications: 'Technical Specifications',
      documentation: 'Product Documentation',
      sourceInfo: 'Source & Verification',
      alternatives: 'Alternative Products from Other Manufacturers',
      relatedProducts: 'Related Components',
      viewOfficialPage: 'VIEW OFFICIAL PRODUCT PAGE',
      downloadDatasheet: 'DOWNLOAD DATASHEET',
      noDatasheet: 'Official datasheet PDF not indexed for this record.',
      backToSearch: 'Back to search',
    },
    compare: {
      title: 'Technical Product Comparison',
      subtitle: 'Compare up to four electrical or electronic components side by side.',
      emptyTitle: 'No components selected for comparison',
      emptyDesc: 'Select up to 4 products from search results or product pages to compare their technical attributes.',
      browseProducts: 'Explore Products',
      highlightDifferences: 'Highlight differences',
      remove: 'Remove',
      addSlot: 'Add component',
    },
    favorites: {
      title: 'Saved Components & History',
      subtitle: 'Your bookmarked components and recent technical searches.',
      emptyTitle: 'No saved components yet',
      emptyDesc: 'Click Save on any component card or product page to bookmark it here.',
      signInHint: 'Sign in with Google to sync your saved components across devices.',
    },
    footer: {
      tagline: 'Global electronic and electrical components discovery platform.',
      rights: 'All rights reserved.',
    },
  },
  ar: {
    dir: 'rtl',
    nav: {
      home: 'الرئيسية',
      explore: 'استكشاف',
      companies: 'الشركات',
      categories: 'الفئات',
      compare: 'مقارنة',
      favorites: 'المفضلة',
      about: 'حول المنصة',
      admin: 'الإدارة',
      signIn: 'تسجيل الدخول',
      signOut: 'تسجيل الخروج',
    },
    hero: {
      headline: 'طاقة المستقبل. اعثر على كل مكون.',
      description:
        'اكتشف المكونات الإلكترونية والمعدات الصناعية والمنتجات الكهربائية من أبرز المصنعين العالميين في منصة واحدة.',
      searchPlaceholder: 'ابحث عن المكونات، الموديلات، أرقام القطع، أو الشركات المصنعة...',
      searchBtn: 'بحث',
      clearBtn: 'مسح',
      popularCategories: 'الفئات الشائعة',
      popularSearches: 'عمليات بحث شائعة',
      recentSearches: 'عمليات البحث الأخيرة',
    },
    home: {
      featuredManufacturers: 'الشركات المصنعة المميزة',
      featuredManufacturersDesc:
        'تصفح العلامات التجارية الموثقة في الأتمتة الصناعية والقواطع وإلكترونيات القدرة وأشباه الموصلات.',
      viewAllManufacturers: 'كل الشركات',
      viewProducts: 'عرض المنتجات',
      officialWebsite: 'الموقع الرسمي',
      indexedProducts: 'منتجات مفهرسة',
      recentVerifiedComponents: 'أبرز المكونات الموثقة',
      exploreAll: 'استعراض الكتالوج الكامل',
    },
    search: {
      title: 'محرك البحث عن المكونات',
      filters: 'التصفية',
      manufacturers: 'الشركات المصنعة',
      categories: 'الفئات',
      technicalSpecs: 'المواصفات التقنية',
      availabilityAndDocs: 'المصدر والوثائق',
      selectAll: 'تحديد الكل',
      clearAll: 'مسح الكل',
      datasheetAvailable: 'ورقة البيانات متوفرة',
      officialPageAvailable: 'صفحة المنتج الرسمية',
      recentlyUpdated: 'محدث مؤخراً',
      sortBy: 'ترتيب حسب',
      sortRelevance: 'الأكثر صلة',
      sortAlphabetical: 'أبجدياً',
      sortRecent: 'المحدثة مؤخراً',
      resultsCount: 'منتج مطابق',
      noResultsTitle: 'لم يتم العثور على مكونات مطابقة',
      noResultsDesc: 'جرب تعديل رقم الموديل أو إزالة فلاتر الشركات أو البحث حسب الفئة.',
      resetFilters: 'إعادة تعيين الفلاتر',
      addToCompare: 'مقارنة',
      inCompare: 'في المقارنة',
      saveFavorite: 'حفظ',
      savedFavorite: 'محفوظ',
      viewOfficialPage: 'الصفحة الرسمية',
      downloadDatasheet: 'ورقة البيانات',
      partNumber: 'رقم القطعة',
      modelNumber: 'الموديل',
      lastUpdated: 'آخر تحديث',
    },
    product: {
      specifications: 'المواصفات التقنية',
      documentation: 'وثائق المنتج',
      sourceInfo: 'المصدر والتحقق',
      alternatives: 'منتجات بديلة من شركات مصنعة أخرى',
      relatedProducts: 'مكونات ذات صلة',
      viewOfficialPage: 'عرض صفحة المنتج الرسمية',
      downloadDatasheet: 'تحميل ورقة البيانات',
      noDatasheet: 'لم يتم فهرسة ورقة البيانات الرسمية لهذا السجل.',
      backToSearch: 'العودة إلى البحث',
    },
    compare: {
      title: 'المقارنة التقنية للمنتجات',
      subtitle: 'قارن ما يصل إلى أربعة مكونات كهربائية أو إلكترونية جنباً إلى جنب.',
      emptyTitle: 'لم يتم اختيار مكونات للمقارنة',
      emptyDesc: 'اختر حتى 4 منتجات من نتائج البحث أو صفحات المنتجات لمقارنة مواصفاتها.',
      browseProducts: 'استكشاف المنتجات',
      highlightDifferences: 'إبراز الاختلافات',
      remove: 'إزالة',
      addSlot: 'إضافة مكون',
    },
    favorites: {
      title: 'المكونات المحفوظة والسجل',
      subtitle: 'مكوناتك المحفوظة وعمليات البحث التقنية الأخيرة.',
      emptyTitle: 'لا توجد مكونات محفوظة بعد',
      emptyDesc: 'اضغط على حفظ في أي بطاقة منتج لإضافتها هنا.',
      signInHint: 'سجل الدخول بحساب جوجل لمزامنة مكوناتك المحفوظة عبر الأجهزة.',
    },
    footer: {
      tagline: 'المنصة العالمية لاكتشاف المكونات الإلكترونية والكهربائية.',
      rights: 'جميع الحقوق محفوظة.',
    },
  },
  fr: {
    dir: 'ltr',
    nav: {
      home: 'Accueil',
      explore: 'Explorer',
      companies: 'Fabricants',
      categories: 'Catégories',
      compare: 'Comparer',
      favorites: 'Favoris',
      about: 'À propos',
      admin: 'Admin',
      signIn: 'Connexion',
      signOut: 'Déconnexion',
    },
    hero: {
      headline: "PROPULSEZ L'AVENIR. TROUVEZ CHAQUE COMPOSANT.",
      description:
        'Découvrez des composants électroniques, équipements industriels et matériels électriques des plus grands fabricants mondiaux — réunis au même endroit.',
      searchPlaceholder: 'Rechercher composants, modèles, références ou fabricants...',
      searchBtn: 'Rechercher',
      clearBtn: 'Effacer',
      popularCategories: 'Catégories Populaires',
      popularSearches: 'Recherches Populaires',
      recentSearches: 'Recherches Récentes',
    },
    home: {
      featuredManufacturers: 'Fabricants Vedettes',
      featuredManufacturersDesc:
        "Explorez les marques vérifiées d'automatisme industriel, appareillage électrique, alimentation et semi-conducteurs.",
      viewAllManufacturers: 'Tous les fabricants',
      viewProducts: 'Voir les produits',
      officialWebsite: 'Site officiel',
      indexedProducts: 'produits indexés',
      recentVerifiedComponents: 'Sélection de Composants Vérifiés',
      exploreAll: 'Explorer le catalogue',
    },
    search: {
      title: 'Moteur de Recherche de Composants',
      filters: 'Filtres',
      manufacturers: 'Fabricants',
      categories: 'Catégories',
      technicalSpecs: 'Spécifications Techniques',
      availabilityAndDocs: 'Source & Documentation',
      selectAll: 'Tout sélectionner',
      clearAll: 'Tout effacer',
      datasheetAvailable: 'Fiche technique disponible',
      officialPageAvailable: 'Page produit officielle',
      recentlyUpdated: 'Récemment mis à jour',
      sortBy: 'Trier par',
      sortRelevance: 'Pertinence',
      sortAlphabetical: 'Alphabétique',
      sortRecent: 'Mises à jour récentes',
      resultsCount: 'composants trouvés',
      noResultsTitle: 'Aucun composant correspondant',
      noResultsDesc:
        'Essayez de modifier votre référence, de retirer un filtre fabricant ou de rechercher par catégorie.',
      resetFilters: 'Réinitialiser les filtres',
      addToCompare: 'Comparer',
      inCompare: 'Comparé',
      saveFavorite: 'Enregistrer',
      savedFavorite: 'Enregistré',
      viewOfficialPage: 'Page officielle',
      downloadDatasheet: 'Fiche PDF',
      partNumber: 'Référence',
      modelNumber: 'Modèle',
      lastUpdated: 'Mis à jour',
    },
    product: {
      specifications: 'Spécifications Techniques',
      documentation: 'Documentation Produit',
      sourceInfo: 'Source & Vérification',
      alternatives: "Produits Alternatifs d'Autres Fabricants",
      relatedProducts: 'Composants Associés',
      viewOfficialPage: 'VOIR LA PAGE PRODUIT OFFICIELLE',
      downloadDatasheet: 'TÉLÉCHARGER LA FICHE TECHNIQUE',
      noDatasheet: "Aucune fiche PDF officielle n'est indexée pour cette référence.",
      backToSearch: 'Retour à la recherche',
    },
    compare: {
      title: 'Comparateur Technique de Produits',
      subtitle: 'Comparez jusqu’à quatre composants électriques ou électroniques côte à côte.',
      emptyTitle: 'Aucun composant sélectionné',
      emptyDesc: 'Sélectionnez jusqu’à 4 produits depuis la recherche pour comparer leurs caractéristiques.',
      browseProducts: 'Explorer les produits',
      highlightDifferences: 'Surligner les différences',
      remove: 'Retirer',
      addSlot: 'Ajouter un composant',
    },
    favorites: {
      title: 'Composants Enregistrés & Historique',
      subtitle: 'Vos composants sauvegardés et recherches techniques récentes.',
      emptyTitle: 'Aucun composant enregistré',
      emptyDesc: 'Cliquez sur Enregistrer sur un produit pour le retrouver ici.',
      signInHint: 'Connectez-vous avec Google pour synchroniser vos favoris.',
    },
    footer: {
      tagline: 'Plateforme mondiale de découverte de composants électroniques et électriques.',
      rights: 'Tous droits réservés.',
    },
  },
};
