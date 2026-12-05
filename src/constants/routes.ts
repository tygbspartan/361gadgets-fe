export const ROUTES = {
  // Auth routes (shared by both admin and customer)
  LOGIN: "/login",
  REGISTER: "/register",
  VERIFY_EMAIL: "/verify-email",
  FORGOT_PASSWORD: "/forgot-password",
  RESET_PASSWORD: "/reset-password",
  GOOGLE_AUTH_SUCCESS: "/auth/google/success",

  // Admin routes
  ADMIN_DASHBOARD: "/admin",
  ADMIN_PRODUCTS: "/admin/products",
  ADMIN_OFFERS: "/admin/offers", // vendors: their offers; superadmin: all offers
  ADMIN_CATEGORIES: "/admin/categories",
  ADMIN_BRANDS: "/admin/brands",
  ADMIN_GUIDES: "/admin/guides",
  ADMIN_ORDERS: "/admin/orders",
  ADMIN_DISCOUNTS: "/admin/discounts",
  ADMIN_REVIEWS: "/admin/reviews",
  ADMIN_HERO: "/admin/hero",
  ADMIN_VENDORS: "/admin/vendors", // superadmin only
  ADMIN_EARNINGS: "/admin/earnings", // superadmin only — vendor payouts owed
  ADMIN_SETTINGS: "/admin/settings", // self-service profile + password

  // Customer routes
  HOME: "/",
  PRODUCTS: "/products",
  PRODUCT: `/product`,
  CATEGORY: "/category",
  BRAND: "/brand",
  CART: "/cart",
  CHECKOUT: "/checkout",
  ORDER_CONFIRMATION: "/order-confirmation",
  PROFILE: "/profile/settings",
  ORDERS_HISTORY: "/profile/orders",
  MY_REVIEWS: "/profile/reviews",
  WISHLIST: "/wishlist",
  TERMS: "/terms",
  POLICIES: "/policies",
  ABOUT: "/about",
  CONTACT: "/contact",
  BRANDS: "/brands",
  GUIDES: "/guides",
  VENDORS: "/vendors", // seller directory; /vendors/<slug> for one seller
  COMPARE: "/compare",
};
