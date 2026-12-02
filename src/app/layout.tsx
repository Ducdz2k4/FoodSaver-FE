import type { Metadata } from "next";
import localFont from "next/font/local";
import "@/styles/management-typography.css";
import StoreProvider from "@/redux/StoreProvider";
import { AuthProvider } from "@/context/AuthContext";
import { SocketProvider } from "@/context/SocketContext";
import { GlobalClientProviders } from "@/components/common/GlobalClientProviders";
import { GoogleAuthProvider } from "@/components/common/GoogleAuthProvider";

const poppins = localFont({
  src: [
    {
      path: "./fonts/poppins/Poppins-Light.woff2",
      weight: "300",
      style: "normal",
    },
    {
      path: "./fonts/poppins/Poppins-Regular.woff2",
      weight: "400",
      style: "normal",
    },
    {
      path: "./fonts/poppins/Poppins-Italic.woff2",
      weight: "400",
      style: "italic",
    },
    {
      path: "./fonts/poppins/Poppins-Medium.woff2",
      weight: "500",
      style: "normal",
    },
    {
      path: "./fonts/poppins/Poppins-SemiBold.woff2",
      weight: "600",
      style: "normal",
    },
    {
      path: "./fonts/poppins/Poppins-SemiBoldItalic.woff2",
      weight: "600",
      style: "italic",
    },
    {
      path: "./fonts/poppins/Poppins-Bold.woff2",
      weight: "700",
      style: "normal",
    },
    {
      path: "./fonts/poppins/Poppins-ExtraBold.woff2",
      weight: "800",
      style: "normal",
    },
    {
      path: "./fonts/poppins/Poppins-Black.woff2",
      weight: "900",
      style: "normal",
    },
  ],
  variable: "--font-poppins",
  display: "swap",
});

export const metadata: Metadata = {
  title: "FoodSaver | Good food, in its last golden hours",
  description:
    "FoodSaver connects bakeries, convenience stores and neighbours with people nearby who want great food at a fair price, before it expires.",
  icons: {
    icon: [
      { url: "/images/logoFS.png", type: "image/png" },
      { url: "/favicon.ico", sizes: "any" },
    ],
    shortcut: "/images/logoFS.png",
    apple: "/images/logoFS.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi" className={poppins.variable} suppressHydrationWarning>
      <body className={poppins.className} suppressHydrationWarning>
        <GoogleAuthProvider>
          <StoreProvider>
            <AuthProvider>
              <SocketProvider>
              <GlobalClientProviders>
                {children}
              </GlobalClientProviders>
              </SocketProvider>
            </AuthProvider>
          </StoreProvider>
        </GoogleAuthProvider>
      </body>
    </html>
  );
}
