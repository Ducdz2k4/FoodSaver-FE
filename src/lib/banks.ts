/** Names, BINs and local wordmarks from the VietQR bank directory. */
const directory = [
  ["icb", "VietinBank", "970415", "Công Thương", "Công thương Việt Nam"],
  ["vcb", "Vietcombank", "970436", "Ngoại Thương", "Ngoại Thương Việt Nam"],
  ["bidv", "BIDV", "970418", "Đầu tư và Phát triển Việt Nam"],
  ["vba", "Agribank", "970405", "Nông nghiệp và Phát triển Nông thôn Việt Nam"],
  ["ocb", "OCB", "970448", "Phương Đông"],
  ["mb", "MBBank", "970422", "Quân Đội"],
  ["tcb", "Techcombank", "970407", "Kỹ Thương", "Kỹ Thương Việt Nam"],
  ["acb", "ACB", "970416", "Á Châu"],
  ["vpb", "VPBank", "970432", "Việt Nam Thịnh Vượng"],
  ["tpb", "TPBank", "970423", "Tiên Phong"],
  ["stb", "Sacombank", "970403", "Sài Gòn Thương Tín"],
  ["hdb", "HDBank", "970437", "Phát triển Thành phố Hồ Chí Minh"],
  ["vccb", "BVBank", "970454", "Bản Việt", "VietCapitalBank"],
  ["scb", "SCB", "970429", "Sài Gòn"],
  ["vib", "VIB", "970441", "Quốc tế Việt Nam"],
  ["shb", "SHB", "970443", "Sài Gòn Hà Nội"],
  ["eib", "Eximbank", "970431", "Xuất Nhập khẩu Việt Nam"],
  ["msb", "MSB", "970426", "Maritime Bank", "Hàng Hải"],
  ["cake", "CAKE", "546034", "CAKE by VPBank"],
  ["lpb", "LPBank", "970449", "LienVietPostBank", "Lộc Phát Việt Nam"],
  ["seab", "SeABank", "970440", "Đông Nam Á"],
  ["abb", "ABBANK", "970425", "An Bình"],
  ["nab", "Nam A Bank", "970428", "Nam Á"],
  ["bvb", "BaoViet Bank", "970438", "Bảo Việt"],
  ["bab", "Bac A Bank", "970409", "Bắc Á"],
  ["pgb", "PGBank", "970430", "Thịnh vượng và Phát triển"],
  ["klb", "KienlongBank", "970452", "Kiên Long"],
  ["vab", "VietABank", "970427", "Việt Á"],
  ["vietbank", "VietBank", "970433", "Việt Nam Thương Tín"],
  ["coopbank", "Co-opBank", "970446", "Hợp tác xã Việt Nam"],
  ["ubank", "UBank", "546035", "UBank by VPBank"],
] as const;

type BankBrand = { name: string; bin: string; logo: string };

function bankKey(name: string) {
  return name.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/g, "d")
    .replace(/\bngan hang\b|\btmcp\b|\bthuong mai co phan\b/g, "")
    .replace(/[^a-z0-9]/g, "");
}

const brands = new Map<string, BankBrand>();
for (const [code, name, bin, ...aliases] of directory) {
  const brand = { name, bin, logo: `/images/banks/${code}.png` };
  for (const value of [code, name, bin, ...aliases]) brands.set(bankKey(value), brand);
}

export function findBankBrand(...identifiers: (string | null | undefined)[]) {
  for (const identifier of identifiers) {
    if (!identifier) continue;
    const brand = brands.get(bankKey(identifier));
    if (brand) return brand;
  }
}
