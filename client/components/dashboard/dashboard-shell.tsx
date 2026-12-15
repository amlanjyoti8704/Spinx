"use client";

import { ChangeEvent, FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { FileText, LoaderCircle, LogOut, Upload } from "lucide-react";
import { AppNavigation } from "@/components/layout/app-navigation";
import { api } from "@/lib/api";
import { useAuthStore } from "@/store/auth-store";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

type Profile = {
  _id: string;
  headline: string;
  bio: string;
  resumeUrl: string;
  skills: string[];
};

type SkillStat = {
  skill: string;
  count: number;
};

type SkillsOverview = {
  popularSkills: SkillStat[];
  commonSkills: SkillStat[];
};

type ApiResponse<T> = {
  success: boolean;
  data: T;
};

function getErrorMessage(error: unknown) {
  if (typeof error === "object" && error && "response" in error) {
    const response = error.response as {
      data?: { message?: string };
    };

    return response.data?.message ?? "Something went wrong. Please try again.";
  }

  return "Something went wrong. Please try again.";
}

export function DashboardShell() {
  const router = useRouter();

  const user = useAuthStore((state) => state.user);
  const initialized = useAuthStore((state) => state.initialized);
  const logout = useAuthStore((state) => state.logout);

  const [profile, setProfile] = useState<Profile | null>(null);
  const [skillsOverview, setSkillsOverview] = useState<SkillsOverview | null>(null);
  const [headline, setHeadline] = useState("");
  const [bio, setBio] = useState("");

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!initialized) return;

    if (!user) {
      router.replace("/login");
      return;
    }

    async function loadProfile() {
      try {
        const response = await api.get<ApiResponse<Profile | null>>(
          "/profile/me"
        );

        const nextProfile = response.data.data;

        setProfile(nextProfile);
        setHeadline(nextProfile?.headline ?? "");
        setBio(nextProfile?.bio ?? "");
        try {
          const skillsResponse = await api.get<ApiResponse<SkillsOverview>>(
            "/profile/skills-overview"
          );

          setSkillsOverview(skillsResponse.data.data);
        } catch (requestError) {
          setError(getErrorMessage(requestError));
        }
      } catch (requestError) {
        setError(getErrorMessage(requestError));
      } finally {
        setIsLoading(false);
      }
    }

    void loadProfile();
  }, [initialized, router, user]);

  async function handleProfileSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setError(null);
    setMessage(null);
    setIsSaving(true);

    try {
      const response = await api.patch<ApiResponse<Profile>>("/profile/me", {
        headline,
        bio,
      });

      setProfile(response.data.data);
      setMessage("Profile saved.");
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setIsSaving(false);
    }
  }

  async function handleResumeChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];

    if (!file) return;

    if (file.type !== "application/pdf") {
      setError("Please choose a PDF resume.");
      event.target.value = "";
      return;
    }

    setError(null);
    setMessage(null);
    setIsUploading(true);

    try {
      const formData = new FormData();
      formData.append("resume", file);

      const response = await api.post<
        ApiResponse<{ fileName: string; profile: Profile }>
      >("/resume/upload", formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });

      setProfile(response.data.data.profile);
      setHeadline(response.data.data.profile.headline ?? "");
      setBio(response.data.data.profile.bio ?? "");
      try {
        const skillsResponse = await api.get<ApiResponse<SkillsOverview>>(
          "/profile/skills-overview"
        );

        setSkillsOverview(skillsResponse.data.data);
      } catch (requestError) {
        setError(getErrorMessage(requestError));
      }
      setMessage("Resume uploaded and skills extracted.");
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setIsUploading(false);
      event.target.value = "";
    }
  }

  async function handleLogout() {
    await logout();
    router.replace("/login");
  }

  if (!initialized || !user || isLoading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-950 text-slate-200">
        <LoaderCircle className="size-6 animate-spin" />
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-950 px-4 py-8 text-slate-100 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl space-y-6">
        <AppNavigation />
        <header className="flex flex-col gap-4 border-b border-white/10 pb-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            {/* <p className="text-sm uppercase tracking-[0.24em] text-sky-300">
              SPINX
            </p> */}
            <h1 className="mt-2 text-3xl font-semibold">
              Welcome, {user.name}
            </h1>
            <p className="mt-1 text-slate-400">
              Build your profile to unlock better developer matches.
            </p>
          </div>

          {/* <Button type="button" onClick={() => router.push("/matches")}>
            Find matches
          </Button>
            <Button type="button" onClick={() => router.push("/requests")}>
            Connection requests
          </Button>
          <Button type="button" onClick={() => router.push("/chat")}>
            Messages
            </Button> */}
          {/* <Button
            type="button"
            variant="outline"
            onClick={() => void handleLogout()}
            className="text-black"
          >
            <LogOut className="size-4 text-black" />
            Log out
          </Button> */}
        </header>

        {error ? (
          <p className="rounded-xl border border-rose-400/30 bg-rose-400/10 px-4 py-3 text-sm text-rose-100">
            {error}
          </p>
        ) : null}

        {message ? (
          <p className="rounded-xl border border-emerald-400/30 bg-emerald-400/10 px-4 py-3 text-sm text-emerald-100">
            {message}
          </p>
        ) : null}

        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="border border-white/10 bg-white/5 text-slate-100">
            <CardHeader>
              <CardTitle>Profile</CardTitle>
              <CardDescription>
                Tell other developers what you are building.
              </CardDescription>
            </CardHeader>

            <CardContent>
              <form className="space-y-4" onSubmit={handleProfileSubmit}>
                <label className="block space-y-2 text-sm">
                  <span>Headline</span>

                  <Input
                    value={headline}
                    maxLength={120}
                    onChange={(event) => setHeadline(event.target.value)}
                    placeholder="Full-stack developer building useful products"
                  />
                </label>

                <label className="block space-y-2 text-sm">
                  <span>Bio</span>

                  <textarea
                    value={bio}
                    maxLength={1000}
                    onChange={(event) => setBio(event.target.value)}
                    placeholder="Share your experience, interests, and the kind of people you want to meet."
                    className="min-h-32 w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/50"
                  />
                </label>

                <Button type="submit" disabled={isSaving}>
                  {isSaving ? (
                    <LoaderCircle className="size-4 animate-spin" />
                  ) : null}
                  Save profile
                </Button>
              </form>
            </CardContent>
          </Card>

          <div className="space-y-6">
            <Card className="border border-white/10 bg-white/5 text-slate-100">
              <CardHeader>
                <CardTitle>Resume</CardTitle>
                <CardDescription>
                  PDF only, up to 5 MB. Skills are extracted automatically.
                </CardDescription>
              </CardHeader>

              <CardContent>
                <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-sky-300/40 px-4 py-8 text-sm text-sky-100 hover:bg-sky-300/10">
                  {isUploading ? (
                    <LoaderCircle className="size-5 animate-spin" />
                  ) : (
                    <Upload className="size-5" />
                  )}

                  {isUploading
                    ? "Uploading resume..."
                    : profile?.resumeUrl
                      ? "Replace resume"
                      : "Choose a PDF resume"}

                  <input
                    className="sr-only"
                    type="file"
                    accept="application/pdf,.pdf"
                    disabled={isUploading}
                    onChange={handleResumeChange}
                  />
                </label>
              </CardContent>
            </Card>

            <Card className="border border-white/10 bg-white/5 text-slate-100">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="size-4" />
                  Extracted skills
                </CardTitle>

                <CardDescription>
                  These skills will be used for developer recommendations.
                </CardDescription>
              </CardHeader>

              <CardContent className="flex flex-wrap gap-2">
                {profile?.skills.length ? (
                  profile.skills.map((skill) => (
                    <Badge key={skill}>{skill}</Badge>
                  ))
                ) : (
                  <p className="text-sm text-slate-400">
                    Upload a resume to see your skills here.
                  </p>
                )}
              </CardContent>
            </Card>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="border border-white/10 bg-white/5 text-slate-200">
            <CardHeader>
              <CardTitle>Popular Skills</CardTitle>
              <CardDescription>
                Skills used by the most developers on SPINX.
              </CardDescription>
            </CardHeader>

            <CardContent className="space-y-3">
              {skillsOverview?.popularSkills.length ? (
                skillsOverview.popularSkills.map(({ skill, count }) => (
                  <div key={skill} className="flex items-center justify-between">
                    <Badge>{skill}</Badge>
                    <span className="text-sm text-slate-400">
                      {count} developers
                    </span>
                  </div>
                ))
              ) : (
                <p className="text-sm text-slate-400">No skill data yet.</p>
              )}
            </CardContent>
          </Card>

          <Card className="border border-white/10 bg-white/5 text-slate-200">
            <CardHeader>
              <CardTitle>Common With You</CardTitle>
              <CardDescription>
                Skills shared by other developers who have skills in common with you.
              </CardDescription>
            </CardHeader>

            <CardContent className="space-y-3">
              {skillsOverview?.commonSkills.length ? (
                skillsOverview.commonSkills.map(({ skill, count }) => (
                  <div key={skill} className="flex items-center justify-between">
                    <Badge>{skill}</Badge>
                    <span className="text-sm text-slate-400">
                      {count} developers
                    </span>
                  </div>
                ))
              ) : (
                <p className="text-sm text-slate-400">
                  Upload a resume to discover developers with shared skills.
                </p>
              )}
            </CardContent>
          </Card>
        </div>

      </div>
    </main>
  );
}