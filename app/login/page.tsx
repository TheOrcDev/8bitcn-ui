import { GalleryVerticalEnd } from "lucide-react";
import Image from "next/image";
import { LoginForm } from "@/components/ui/8bit/blocks/login-form";

export default function LoginPage() {
  // Container queries at the md and lg widths: the page looks the same at full
  // width and stacks when it's shown in a narrower frame, like a docs preview.
  return (
    <div className="@container w-full">
      <div className="grid min-h-svh @5xl:grid-cols-2">
        <div className="flex min-w-0 flex-col gap-4 @3xl:p-10 @sm:p-6 p-2">
          <div className="flex @3xl:justify-start justify-center gap-2">
            {/** biome-ignore lint/a11y/useValidAnchor: We're linking to the top of the page */}
            <a className="flex items-center gap-2 font-medium" href="#">
              <div className="flex size-6 items-center justify-center rounded-md bg-primary text-primary-foreground">
                <GalleryVerticalEnd className="size-4" />
              </div>
              Acme Inc.
            </a>
          </div>
          <div className="flex min-w-0 flex-1 items-center justify-center">
            <div className="w-full min-w-0 max-w-md">
              <LoginForm />
            </div>
          </div>
        </div>
        <div className="relative @5xl:block hidden bg-muted">
          <Image
            alt="Login background"
            className="absolute inset-0 h-full w-full object-cover dark:brightness-[0.2] dark:grayscale"
            height={1200}
            src="/placeholder.svg"
            width={1200}
          />
        </div>
      </div>
    </div>
  );
}
