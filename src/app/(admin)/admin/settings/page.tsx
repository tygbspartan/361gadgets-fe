"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  useUpdateProfileMutation,
  useChangePasswordMutation,
} from "@/lib/redux/features/auth/authApi";
import { useAppDispatch, useAppSelector } from "@/lib/redux/hooks";
import { updateUser, logout } from "@/lib/redux/features/auth/authSlice";
import { ROUTES } from "@/constants/routes";
import { isScopedVendor } from "@/constants/roles";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Save, Loader2, AlertCircle, KeyRound, CheckCircle, Upload, Trash2 } from "lucide-react";
import Image from "next/image";
import { useRef } from "react";
import { useUploadMyLogoMutation, useDeleteMyLogoMutation } from "@/lib/redux/features/vendors/vendorsApi";

// Success / error line under a form. Declared outside the page so it keeps
// its identity between renders.
function Notice({
  msg,
}: {
  msg: { type: "ok" | "err"; text: string } | null;
}) {
  return msg ? (
    <p
      className={
        "text-sm flex items-center gap-1 " +
        (msg.type === "ok" ? "text-green-600" : "text-primary")
      }
    >
      {msg.type === "ok" ? (
        <CheckCircle className="h-4 w-4" />
      ) : (
        <AlertCircle className="h-4 w-4" />
      )}
      {msg.text}
    </p>
  ) : null;
}

export default function AdminSettingsPage() {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const user = useAppSelector((state) => state.auth.user);
  const isVendor = isScopedVendor(user?.role);

  const [updateProfile, { isLoading: isSaving }] = useUpdateProfileMutation();
  const [changePassword, { isLoading: isChanging }] =
    useChangePasswordMutation();

  // ---- Profile form ----
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [phone, setPhone] = useState("");
  const [companyName, setCompanyName] = useState("");
  // Logo: uploaded as a file (shown in the admin header and on the public page).
  const [uploadMyLogo, { isLoading: isUploadingLogo }] = useUploadMyLogoMutation();
  const [deleteMyLogo, { isLoading: isDeletingLogo }] = useDeleteMyLogoMutation();
  const logoInputRef = useRef<HTMLInputElement>(null);
  const [logoMsg, setLogoMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [shopAddress, setShopAddress] = useState("");
  const [mapUrl, setMapUrl] = useState("");
  const [profileMsg, setProfileMsg] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  useEffect(() => {
    if (user) {
      setFirstName(user.firstName ?? "");
      setLastName(user.lastName ?? "");
      setPhone(user.phone ?? "");
      setCompanyName(user.companyName ?? "");
      setShopAddress(user.shopAddress ?? "");
      setMapUrl(user.mapUrl ?? "");
    }
  }, [user]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileMsg(null);
    try {
      const res = await updateProfile({
        firstName: firstName.trim() || undefined,
        lastName: lastName.trim() || undefined,
        phone: phone.trim() || undefined,
        ...(isVendor
          ? {
              companyName: companyName.trim() || undefined,
              shopAddress: shopAddress.trim() || null,
              mapUrl: mapUrl.trim() || null,
            }
          : {}),
      }).unwrap();
      // Keep the cached user (header, sidebar) in sync.
      dispatch(updateUser(res.data));
      setProfileMsg({ type: "ok", text: "Profile updated successfully." });
    } catch (err: any) {
      setProfileMsg({
        type: "err",
        text: err?.data?.message || "Failed to update profile.",
      });
    }
  };

  // ---- Password form ----
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [pwMsg, setPwMsg] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwMsg(null);

    if (!currentPassword || !newPassword) {
      setPwMsg({ type: "err", text: "All password fields are required." });
      return;
    }
    if (newPassword.length < 8) {
      setPwMsg({
        type: "err",
        text: "New password must be at least 8 characters.",
      });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwMsg({ type: "err", text: "New passwords do not match." });
      return;
    }
    if (newPassword === currentPassword) {
      setPwMsg({
        type: "err",
        text: "New password must be different from the current password.",
      });
      return;
    }

    try {
      await changePassword({ currentPassword, newPassword }).unwrap();
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      // Changing the password revokes every existing session (this one
      // included), so the current token is now dead. Sign out cleanly and send
      // the user back to login instead of letting the next request 401.
      setPwMsg({
        type: "ok",
        text: "Password changed. Please sign in again with your new password.",
      });
      setTimeout(() => {
        dispatch(logout());
        router.push(ROUTES.LOGIN);
      }, 1800);
    } catch (err: any) {
      setPwMsg({
        type: "err",
        text: err?.data?.message || "Failed to change password.",
      });
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Settings</h1>
        <p className="text-gray-600 mt-1">
          Manage your {isVendor ? "vendor" : "account"} profile and password
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Profile */}
        <Card>
          <CardHeader>
            <CardTitle>Profile</CardTitle>
            <CardDescription>
              {isVendor
                ? "Your company details shown across the store."
                : "Your account details."}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSaveProfile} className="space-y-4">
              {isVendor && (
                <>
                  <div>
                    <Label htmlFor="companyName">Company Name</Label>
                    <Input
                      id="companyName"
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      placeholder="Your company / store name"
                      className="mt-2"
                    />
                  </div>
                  <div>
                    <Label htmlFor="logoFile">Logo</Label>
                    <div className="mt-2 flex items-center gap-4">
                      <div className="relative flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-lg border bg-muted">
                        {user?.logoUrl ? (
                          <Image src={user.logoUrl} alt="Your logo" fill sizes="64px" className="object-contain p-1" />
                        ) : (
                          <span className="text-xs text-muted-foreground">No logo</span>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <input
                          ref={logoInputRef}
                          id="logoFile"
                          type="file"
                          accept="image/png,image/jpeg,image/webp,image/avif"
                          className="hidden"
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            e.target.value = "";
                            if (!file) return;
                            setLogoMsg(null);
                            if (file.size > 2 * 1024 * 1024) {
                              setLogoMsg({ type: "err", text: "The image must be 2 MB or smaller." });
                              return;
                            }
                            const fd = new FormData();
                            fd.append("logo", file);
                            try {
                              const updated = await uploadMyLogo(fd).unwrap();
                              dispatch(updateUser({ logoUrl: updated.logoUrl }));
                              setLogoMsg({ type: "ok", text: "Logo updated." });
                            } catch (err: any) {
                              setLogoMsg({ type: "err", text: err?.data?.message || "Couldn't upload the logo." });
                            }
                          }}
                        />
                        <Button type="button" variant="outline" size="sm" disabled={isUploadingLogo} onClick={() => logoInputRef.current?.click()}>
                          {isUploadingLogo ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Upload className="mr-2 h-4 w-4" />}
                          {user?.logoUrl ? "Change logo" : "Upload logo"}
                        </Button>
                        {user?.logoUrl && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            disabled={isDeletingLogo}
                            onClick={async () => {
                              setLogoMsg(null);
                              try {
                                await deleteMyLogo().unwrap();
                                dispatch(updateUser({ logoUrl: null }));
                                setLogoMsg({ type: "ok", text: "Logo removed." });
                              } catch (err: any) {
                                setLogoMsg({ type: "err", text: err?.data?.message || "Couldn't remove the logo." });
                              }
                            }}
                          >
                            <Trash2 className="mr-2 h-4 w-4" /> Remove
                          </Button>
                        )}
                      </div>
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      PNG, JPG, WebP or AVIF, up to 2 MB. A square image on a plain background works best. It&apos;s
                      saved straight away.
                    </p>
                    {logoMsg && (
                      <p className={`mt-1 text-sm ${logoMsg.type === "ok" ? "text-green-700" : "text-destructive"}`}>{logoMsg.text}</p>
                    )}
                  </div>
                  <div>
                    <Label htmlFor="shopAddress">Shop address</Label>
                    <Input
                      id="shopAddress"
                      value={shopAddress}
                      onChange={(e) => setShopAddress(e.target.value)}
                      placeholder="e.g. New Road, Kathmandu"
                      maxLength={200}
                      className="mt-2"
                    />
                  </div>
                  <div>
                    <Label htmlFor="mapUrl">Google Maps link</Label>
                    <Input
                      id="mapUrl"
                      value={mapUrl}
                      onChange={(e) => setMapUrl(e.target.value)}
                      placeholder="https://maps.app.goo.gl/…"
                      className="mt-2"
                    />
                    <p className="mt-1 text-xs text-muted-foreground">
                      In Google Maps, open your shop, tap Share and copy the link. Shoppers see a map and
                      &ldquo;View on map&rdquo; on your page and offers.
                      {user?.vendorSlug && (
                        <>
                          {" "}
                          <a href={`/vendors/${user.vendorSlug}`} target="_blank" className="underline">
                            View your public page
                          </a>
                          {user.isAuthorized ? " (Authorised)." : "."}
                        </>
                      )}
                    </p>
                  </div>
                </>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="firstName">First Name</Label>
                  <Input
                    id="firstName"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    className="mt-2"
                  />
                </div>
                <div>
                  <Label htmlFor="lastName">Last Name</Label>
                  <Input
                    id="lastName"
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    className="mt-2"
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="phone">Phone</Label>
                <Input
                  id="phone"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="mt-2"
                />
              </div>

              <div>
                <Label>Email</Label>
                <Input value={user?.email ?? ""} disabled className="mt-2" />
                <p className="text-xs text-gray-500 mt-1">
                  Email cannot be changed.
                </p>
              </div>

              <Notice msg={profileMsg} />

              <div className="flex justify-end">
                <Button type="submit" disabled={isSaving}>
                  {isSaving ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Save className="h-4 w-4 mr-2" />
                      Save Changes
                    </>
                  )}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        {/* Change password */}
        <Card>
          <CardHeader>
            <CardTitle>Change Password</CardTitle>
            <CardDescription>
              Enter your current password and choose a new one.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleChangePassword} className="space-y-4">
              <div>
                <Label htmlFor="currentPassword">Current Password</Label>
                <Input
                  id="currentPassword"
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="mt-2"
                />
              </div>
              <div>
                <Label htmlFor="newPassword">New Password</Label>
                <Input
                  id="newPassword"
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="At least 8 characters"
                  className="mt-2"
                />
              </div>
              <div>
                <Label htmlFor="confirmPassword">Confirm New Password</Label>
                <Input
                  id="confirmPassword"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="mt-2"
                />
              </div>

              <Notice msg={pwMsg} />

              <div className="flex justify-end">
                <Button type="submit" variant="outline" disabled={isChanging}>
                  {isChanging ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Changing...
                    </>
                  ) : (
                    <>
                      <KeyRound className="h-4 w-4 mr-2" />
                      Change Password
                    </>
                  )}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
