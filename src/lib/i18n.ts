import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

export const LANG_STORAGE_KEY = 'freshcart_lang_v1';

const resources = {
  en: {
    translation: {
      announcement: 'Free delivery on orders over $35 • Use code FRESH10 for 10% off',
      tagline: '30-min delivery',
      searchPlaceholder: 'Search milk, avocados, sourdough, coffee...',
      nav: {
        shopAll: 'Shop All',
        organic: 'Organic',
        orders: 'Orders',
        signIn: 'Sign in',
        cart: 'Cart',
      },
      hero: {
        badge: 'Freshness delivered in 30 minutes',
        title: 'Fresh groceries & daily essentials, right to your door.',
        subtitle:
          'Shop farm-picked organic produce, pasture-raised dairy, artisan bakery, and pantry staples with zero hassle and transparent pricing.',
        shopNow: 'Shop Now',
        browseOrganic: 'Browse Organic',
      },
      sections: {
        shopByCategory: 'Shop by Category',
        shopByCategorySub: 'Everything you need for the week ahead.',
        weeklyFavorites: 'Weekly Favorites',
        weeklyFavoritesSub: 'Most loved staples by FreshCart shoppers.',
        bestDeals: "Today's Best Deals",
        limitedSavings: 'Limited-time savings',
        viewAll: 'View all',
      },
      orders: {
        title: 'My Orders',
        subtitle: 'Track your recent grocery deliveries and live status updates.',
        liveActive: 'Live tracking active',
      },
    },
  },
  hi: {
    translation: {
      announcement: '$35 से अधिक ऑर्डर पर मुफ़्त डिलीवरी • कोड FRESH10 से 10% छूट पाएँ',
      tagline: '30-मिनट डिलीवरी',
      searchPlaceholder: 'दूध, एवोकाडो, ब्रेड, कॉफ़ी खोजें...',
      nav: {
        shopAll: 'सभी उत्पाद',
        organic: 'ऑर्गेनिक',
        orders: 'ऑर्डर',
        signIn: 'साइन इन',
        cart: 'कार्ट',
      },
      hero: {
        badge: '30 मिनट में ताज़ी डिलीवरी',
        title: 'ताज़ी सब्ज़ियाँ और रोज़मर्रा का सामान, सीधे आपके घर।',
        subtitle:
          'खेतों से ताज़े ऑर्गेनिक उत्पाद, डेयरी, बेकरी और किचन की ज़रूरी चीज़ें बिना किसी झंझट के ऑर्डर करें।',
        shopNow: 'अभी खरीदें',
        browseOrganic: 'ऑर्गेनिक देखें',
      },
      sections: {
        shopByCategory: 'श्रेणी के अनुसार खरीदें',
        shopByCategorySub: 'हफ़्ते भर की हर ज़रूरत एक जगह।',
        weeklyFavorites: 'लोकप्रिय उत्पाद',
        weeklyFavoritesSub: 'FreshCart ग्राहकों की सबसे पसंदीदा चीज़ें।',
        bestDeals: 'आज के बेहतरीन ऑफ़र',
        limitedSavings: 'सीमित समय की बचत',
        viewAll: 'सभी देखें',
      },
      orders: {
        title: 'मेरे ऑर्डर',
        subtitle: 'अपनी डिलीवरी का लाइव स्टेटस और ऑर्डर हिस्ट्री देखें।',
        liveActive: 'लाइव ट्रैकिंग चालू',
      },
    },
  },
};

function getInitialLanguage(): string {
  try {
    const saved = localStorage.getItem(LANG_STORAGE_KEY);
    if (saved === 'en' || saved === 'hi') return saved;
  } catch {
    // ignore storage errors
  }
  return 'en';
}

i18n.use(initReactI18next).init({
  resources,
  lng: getInitialLanguage(),
  fallbackLng: 'en',
  interpolation: {
    escapeValue: false,
  },
});

export default i18n;
