"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { GoogleLogin } from "@react-oauth/google";
import { ArrowRight, Eye, EyeOff, KeyRound, Loader2, Lock, Mail, MapPin, Phone, User } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";

const googleClientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;

type RegisterStep = "form" | "password";

function RegisterForm() {
  const [step, setStep] = useState<RegisterStep>("form");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPasswordValue] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [loading, setLoading] = useState(false);

  const { register, googleLogin, setPassword, refreshUser } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawRedirect = searchParams.get("redirect");
  const safeRedirectUrl = rawRedirect && rawRedirect.startsWith("/") && !rawRedirect.startsWith("//") ? rawRedirect : null;

  const goAfterAuth = async (fallbackUser?: { role?: string; partnerCapability?: string } | null) => {
    let currentUser = fallbackUser;
    try {
      const refreshed = await refreshUser();
      if (refreshed) currentUser = refreshed;
    } catch {
      // Proceed with fallbackUser if refreshUser fails
    }
    const isAdmin = currentUser?.role?.toUpperCase() === "ADMIN" || currentUser?.role?.toUpperCase() === "SYS_ADMIN";
    const isPartner = currentUser?.partnerCapability === "VERIFIED";
    router.push(safeRedirectUrl || (isAdmin ? "/admin" : isPartner ? "/partner/dashboard" : "/"));
    router.refresh();
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (fullName.trim().length < 2) {
      toast.error("Họ và tên phải có ít nhất 2 ký tự.");
      return;
    }
    if (password.length < 6) {
      toast.error("Mật khẩu phải có ít nhất 6 ký tự.");
      return;
    }
    if (password !== confirmPassword) {
      toast.error("Mật khẩu nhập lại không khớp.");
      return;
    }

    try {
      setLoading(true);
      const result = await register({
        fullName: fullName.trim(),
        email: email.trim().toLowerCase(),
        password,
        phone: phone.trim() || undefined,
        address: address.trim() || undefined,
      });

      toast.success("Đăng ký tài khoản thành công!");
      await goAfterAuth(result.user);
    } catch (error: any) {
      if (error?.status === "FETCH_ERROR" || error?.error?.includes("fetch")) {
        toast.error("Không thể kết nối đến máy chủ. Vui lòng kiểm tra lại dịch vụ Backend!");
      } else {
        toast.error(error?.data?.message || error?.message || "Đăng ký thất bại");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSuccess = async (credential: string) => {
    try {
      setLoading(true);
      const result = await googleLogin(credential);
      if (result.requirePassword) {
        setStep("password");
        toast.info("Đây là lần đầu bạn đăng ký bằng Google. Hãy tạo mật khẩu cho tài khoản.");
        return;
      }
      toast.success("Đăng nhập Google thành công!");
      await goAfterAuth(result.user);
    } catch (error: any) {
      toast.error(error?.data?.message || error?.message || "Đăng ký Google thất bại");
    } finally {
      setLoading(false);
    }
  };

  const handleSetPassword = async (event: React.FormEvent) => {
    event.preventDefault();
    if (newPassword.length < 6) {
      toast.error("Mật khẩu phải có ít nhất 6 ký tự.");
      return;
    }

    try {
      setLoading(true);
      await setPassword(newPassword);
      toast.success("Đã tạo mật khẩu. Tài khoản của bạn đã sẵn sàng.");
      await goAfterAuth();
    } catch (error: any) {
      toast.error(error?.data?.message || error?.message || "Không thể tạo mật khẩu");
    } finally {
      setLoading(false);
    }
  };

  const loginHref = safeRedirectUrl ? `/login?redirect=${encodeURIComponent(safeRedirectUrl)}` : "/login";

  return (
    <div className="w-full max-w-lg p-8 sm:p-9 rounded-3xl bg-white/95 backdrop-blur-xl border border-stone-200/90 shadow-2xl space-y-5">
      <div className="text-center space-y-2">
        <Link href="/" className="inline-flex items-center gap-2.5 mb-1 group">
          <div className="relative size-9 sm:size-10 rounded-full overflow-hidden shadow-sm border border-emerald-100 group-hover:scale-105 transition-transform bg-white">
            <Image
              src="/images/logoFS.png"
              alt="FoodSaver Logo"
              fill
              sizes="40px"
              className="object-cover"
              priority
            />
          </div>
          <span className="font-black text-lg tracking-tight text-[#00615f] uppercase">FOODSAVER</span>
        </Link>
        <h2 className="text-2xl font-black text-foreground tracking-tight">
          {step === "form" ? "Tạo Tài Khoản Mới" : "Tạo Mật Khẩu"}
        </h2>
        <p className="text-xs text-muted-foreground">
          {step === "form"
            ? "Gia nhập cộng đồng giải cứu thực phẩm thông minh"
            : "Mật khẩu này dùng cho các lần đăng nhập bằng email sau"}
        </p>
      </div>

      {step === "form" && (
        <>
          <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
            <div className="space-y-1.5">
              <label className="font-bold text-foreground block">Họ và tên *</label>
              <div className="relative">
                <User className="size-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={fullName}
                  onChange={(event) => setFullName(event.target.value)}
                  placeholder="Nguyễn Văn A"
                  required
                  minLength={2}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-stone-200/90 focus:outline-none focus:ring-2 focus:ring-[#00615f]/20 focus:border-[#00615f] text-xs transition bg-white"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="font-bold text-foreground block">Email đăng nhập *</label>
              <div className="relative">
                <Mail className="size-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="ten@foodsaver.vn"
                  required
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-stone-200/90 focus:outline-none focus:ring-2 focus:ring-[#00615f]/20 focus:border-[#00615f] text-xs transition bg-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="font-bold text-foreground block">Mật khẩu (≥ 6 ký tự) *</label>
                <div className="relative">
                  <Lock className="size-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(event) => setPasswordValue(event.target.value)}
                    placeholder="••••••••"
                    required
                    minLength={6}
                    className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-stone-200/90 focus:outline-none focus:ring-2 focus:ring-[#00615f]/20 focus:border-[#00615f] text-xs transition bg-white"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="font-bold text-foreground block">Nhập lại mật khẩu *</label>
                <div className="relative">
                  <Lock className="size-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showConfirmPassword ? "text" : "password"}
                    value={confirmPassword}
                    onChange={(event) => setConfirmPassword(event.target.value)}
                    placeholder="••••••••"
                    required
                    minLength={6}
                    className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-stone-200/90 focus:outline-none focus:ring-2 focus:ring-[#00615f]/20 focus:border-[#00615f] text-xs transition bg-white"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    aria-label={showConfirmPassword ? "Ẩn mật khẩu nhập lại" : "Hiện mật khẩu nhập lại"}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                  >
                    {showConfirmPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="font-bold text-foreground block">Số điện thoại</label>
                <div className="relative">
                  <Phone className="size-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={phone}
                    onChange={(event) => setPhone(event.target.value)}
                    placeholder="0912345678"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-stone-200/90 focus:outline-none focus:ring-2 focus:ring-[#00615f]/20 focus:border-[#00615f] text-xs transition bg-white"
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <label className="font-bold text-foreground block">Địa chỉ / Khu vực</label>
                <div className="relative">
                  <MapPin className="size-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={address}
                    onChange={(event) => setAddress(event.target.value)}
                    placeholder="Quận/Huyện, Tỉnh/TP"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-stone-200/90 focus:outline-none focus:ring-2 focus:ring-[#00615f]/20 focus:border-[#00615f] text-xs transition bg-white"
                  />
                </div>
              </div>
            </div>

            <div className="pt-1">
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-xl bg-[#00615f] hover:bg-[#089184] text-white font-bold text-xs sm:text-sm shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {loading ? <Loader2 className="size-4 animate-spin" /> : <><span>Tạo tài khoản ngay</span><ArrowRight className="size-4" /></>}
              </button>
            </div>
          </form>

          <div className="relative flex items-center gap-3 text-[11px] text-stone-400">
            <div className="h-px flex-1 bg-stone-200" />
            <span>HOẶC</span>
            <div className="h-px flex-1 bg-stone-200" />
          </div>

          {googleClientId ? (
            <div className="flex justify-center">
              <GoogleLogin
                text="signup_with"
                onSuccess={(response) => response.credential && handleGoogleSuccess(response.credential)}
                onError={() => toast.error("Đăng ký Google thất bại")}
                useOneTap={false}
                theme="outline"
                size="large"
                width="380"
              />
            </div>
          ) : (
            <button
              type="button"
              onClick={() => toast.error("Google OAuth chưa được cấu hình. Hãy thêm NEXT_PUBLIC_GOOGLE_CLIENT_ID.")}
              className="w-full py-3 rounded-xl border border-stone-300 bg-white text-stone-700 font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              Đăng ký với Google
            </button>
          )}
        </>
      )}

      {step === "password" && (
        <form onSubmit={handleSetPassword} className="space-y-4 text-xs">
          <div className="rounded-2xl bg-sky-50 border border-sky-100 p-4 text-center text-xs text-sky-800">
            Bạn đã đăng ký bằng Google thành công. Tạo mật khẩu để lần sau có thể đăng nhập bằng email.
          </div>
          <div className="relative">
            <KeyRound className="size-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type={showNewPassword ? "text" : "password"}
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
              minLength={6}
              required
              placeholder="Mật khẩu mới (tối thiểu 6 ký tự)"
              className="w-full pl-10 pr-10 py-3 rounded-xl border border-stone-200 focus:outline-none focus:ring-2 focus:ring-[#00615f]/20 bg-white"
            />
            <button
              type="button"
              onClick={() => setShowNewPassword(!showNewPassword)}
              aria-label={showNewPassword ? "Ẩn mật khẩu mới" : "Hiện mật khẩu mới"}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
            >
              {showNewPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-[#00615f] hover:bg-[#089184] text-white font-bold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            {loading ? <Loader2 className="size-4 animate-spin" /> : "Lưu mật khẩu và tiếp tục"}
          </button>
        </form>
      )}

      <div className="text-center text-xs text-muted-foreground">
        Đã có tài khoản?{" "}
        <Link href={loginHref} className="font-bold text-[#00615f] hover:underline">
          Đăng nhập ngay
        </Link>
      </div>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center min-h-[400px]">
          <Loader2 className="size-8 animate-spin text-[#00615f]" />
        </div>
      }
    >
      <RegisterForm />
    </Suspense>
  );
}
