export const colors = { ink: "#1b1d45", pink: "#c4185c", teal: "#0d6a68", gold: "#f5b51b", lime: "#e3efe9", white: "#fffdf6", sky: "#a5d0cf", line: "#b9c6c9", soft: "#55567a", error: "#a5123f" }
export const fonts = { display: "Shrikhand_400Regular", body: "Hind_400Regular", medium: "Hind_500Medium", bold: "Hind_600SemiBold" }
export const PAGE = 18

/** The website's prints (../art.js), in the app's pictures. */
export const PRINTS: Record<string, { name: string; plain: string; tile: string; note: string }> = {
  fish: { name: "Machhli", plain: "fish", tile: "#f5b51b", note: "Fish fill the borders of Mithila painting, where they stand for luck and plenty. Ours swim in rows, each one packed with fine line work." },
  dance: { name: "Tarpa", plain: "dancers", tile: "#a5d0cf", note: "Warli painters build a person from two triangles and a circle. This print joins them hand in hand, after the tarpa dance." },
  star: { name: "Sitara", plain: "star", tile: "#f3a9bb", note: "Ajrakh cloth from Kutch and Sindh is block printed in indigo and madder. We borrowed its strict star grid and its two colours." },
  feather: { name: "Morpankh", plain: "peacock feather", tile: "#f4924a", note: "The peacock turns up in folk art all over India. We kept only the eye of the feather and repeated it like a truck painter would." },
}
export const tileOf = (print: string) => PRINTS[print]?.tile ?? colors.sky
export const printName = (print: string) => (PRINTS[print] ? `${PRINTS[print].name} print` : "")
export const money = (n: number) => "₹" + String(n).replace(/(\d)(?=(\d\d)+\d$)/g, "$1,")
