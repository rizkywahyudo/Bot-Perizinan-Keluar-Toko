import "./globals.css";

export const metadata = {
  title: "Izin Keluar Area Toko MOI",
  description: "Pencatatan izin keluar dan kembali area toko MOI.",
  manifest: "/manifest.json",
  themeColor: "#8062bd"
};

export default function RootLayout({ children }) {
  return <html lang="id"><body>{children}</body></html>;
}