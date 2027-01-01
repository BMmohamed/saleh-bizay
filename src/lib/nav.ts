import "server-only";
import { getBikes } from "./data";
import { nav, type NavLink } from "./site";

/** قسم المستعملة وقسم المميزة يظهران وحدهما عندما تُضاف لهما دراجة */
export async function getNav(): Promise<NavLink[]> {
  const [used, featured] = await Promise.all([getBikes("used"), getBikes("featured")]);
  const empty = new Set([!used.length && "/bikes/used", !featured.length && "/bikes/featured"]);
  return nav.filter((n) => !empty.has(n.href));
}
