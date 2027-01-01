export type NavLink = { href: string; label: string };

export const nav: NavLink[] = [
  { href: "/", label: "الرئيسية" },
  { href: "/bikes/new", label: "دراجات جديدة" },
  { href: "/bikes/used", label: "دراجات مستعملة" },
  { href: "/bikes/featured", label: "المميزة" },
  { href: "/sell", label: "بع دراجتك" },
  { href: "/#contact", label: "تواصل معنا" },
];
