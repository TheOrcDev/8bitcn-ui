"use client";

import { PixelRects } from "@/components/pixel-rects";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@/components/ui/8bit/avatar";
import { Badge } from "@/components/ui/8bit/badge";
import { Button } from "@/components/ui/8bit/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/8bit/card";

// The GitHub and X icons, also written into the copied card code.
export const GITHUB_PIXELS =
  "200,80 184,64 200,96 168,48 72,48 72,64 88,48 152,48 104,48 136,48 120,48 168,64 104,64 136,64 120,64 56,64 40,80 40,96 40,112 40,128 56,80 56,96 56,112 56,128 184,80 184,96 184,112 168,80 184,144 72,80 88,144 184,128 72,144 168,144 152,144 136,144 104,144 168,128 72,128 168,160 152,160 88,192 72,176 56,176 56,160 40,160 152,176 88,176 152,192 168,192 72,192 168,176 184,176 184,160 200,160 200,128 200,144 40,144 200,112";
export const X_PIXELS =
  "40,40 56,40 72,56 88,72 104,88 120,104 136,120 152,136 168,152 200,184 200,200 184,200 152,168 168,184 184,168 136,152 120,136 104,120 88,104 72,88 56,72 40,56 136,104 152,88 200,40 40,200 152,88 168,72 184,56 104,136 88,152 72,168 56,184";

const WHITESPACE_REGEX = /\s+/;

interface ProfileCardProps {
  avatarUrl: string;
  badgeTitle: string;
  description: string;
  isRetroAvatar: boolean;
  name: string;
  safeGithubUrl: string;
  safeXUrl: string;
}

function getInitials(name: string) {
  if (!name) {
    return "?";
  }
  const parts = name.trim().split(WHITESPACE_REGEX);
  const initials = parts
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
  return initials || "?";
}

export default function ProfileCard({
  name,
  avatarUrl,
  badgeTitle,
  isRetroAvatar,
  safeGithubUrl,
  safeXUrl,
  description,
}: ProfileCardProps) {
  return (
    <Card className="w-full max-w-md">
      <CardHeader className="flex flex-col items-center gap-2">
        <Avatar className="size-20" variant={isRetroAvatar ? "pixel" : "retro"}>
          <AvatarImage alt={name || "Avatar"} src={avatarUrl} />
          <AvatarFallback>{getInitials(name)}</AvatarFallback>
        </Avatar>

        <CardTitle>
          <h3 className="text-center">{name || "Your Name"}</h3>
        </CardTitle>

        {badgeTitle ? <Badge>{badgeTitle}</Badge> : null}
      </CardHeader>
      <CardContent className="flex flex-col items-center gap-4">
        {description && (
          <p className="mx-auto w-3/4 text-center text-muted-foreground text-sm">
            {description}
          </p>
        )}

        <div className="flex items-center justify-center gap-4">
          <div className="flex items-center gap-3 text-sm">
            {safeGithubUrl && (
              <Button asChild size="icon">
                <a href={safeGithubUrl} rel="noopener" target="_blank">
                  <svg
                    className="size-7"
                    fill="currentColor"
                    height="50"
                    stroke="currentColor"
                    strokeWidth="0.25"
                    viewBox="0 0 256 256"
                    width="50"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <title>GitHub</title>
                    <PixelRects pixels={GITHUB_PIXELS} />
                  </svg>
                </a>
              </Button>
            )}

            {safeGithubUrl && safeXUrl && (
              <span className="text-muted-foreground">•</span>
            )}

            {safeXUrl && (
              <Button asChild size="icon">
                <a href={safeXUrl} rel="noopener" target="_blank">
                  <svg
                    className="size-6"
                    fill="currentColor"
                    height="50"
                    stroke="currentColor"
                    strokeWidth="0.25"
                    viewBox="0 0 256 256"
                    width="50"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <title>X (Twitter)</title>
                    <PixelRects pixels={X_PIXELS} />
                  </svg>
                </a>
              </Button>
            )}
          </div>
        </div>
      </CardContent>
      <CardFooter className="justify-end gap-2" />
    </Card>
  );
}
