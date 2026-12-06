"use client";

import { Field, FieldError } from "@ui-sdk/react/field";
import { useId, useState } from "react";

import { cn } from "@/lib/utils";

import { Button } from "@/components/ui/8bit/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/8bit/card";
import { Input } from "@/components/ui/8bit/input";
import { Label } from "@/components/ui/8bit/label";

export interface LoginFormProps
  extends Omit<React.ComponentPropsWithoutRef<"div">, "onSubmit"> {
  /** Called with the email once the browser's checks pass. The password never leaves the form. */
  onLogin?: (email: string) => void;
}

const fieldErrorClasses = "retro text-destructive text-xs";

export function LoginForm({ className, onLogin, ...props }: LoginFormProps) {
  const id = useId();
  const [loggedInAs, setLoggedInAs] = useState<string | null>(null);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const email = new FormData(event.currentTarget).get("email");
    const value = typeof email === "string" ? email : "";
    setLoggedInAs(value);
    onLogin?.(value);
  }

  return (
    <div className={cn("flex min-w-0 flex-col gap-6", className)} {...props}>
      <Card className="min-w-0">
        <CardHeader>
          <CardTitle className="text-2xl">Login</CardTitle>
          <CardDescription className="text-xs">
            Enter your email below to login to your account
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit}>
            <div className="flex flex-col gap-6">
              <Field className="grid min-w-0 gap-2" name="email">
                <Label htmlFor={`${id}-email`}>Email</Label>
                <Input
                  autoComplete="email"
                  id={`${id}-email`}
                  placeholder="m@example.com"
                  required
                  type="email"
                />
                <FieldError className={fieldErrorClasses} match="valueMissing">
                  Enter your email to start.
                </FieldError>
                <FieldError className={fieldErrorClasses} match="typeMismatch">
                  Enter an email like m@example.com.
                </FieldError>
              </Field>
              <Field className="grid min-w-0 gap-2" name="password">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-2">
                  <Label htmlFor={`${id}-password`}>Password</Label>
                  <a
                    href="#"
                    className="inline-block text-xs underline-offset-4 hover:underline"
                  >
                    Forgot password?
                  </a>
                </div>
                <Input
                  autoComplete="current-password"
                  id={`${id}-password`}
                  required
                  type="password"
                />
                <FieldError className={fieldErrorClasses} match="valueMissing">
                  Enter your password.
                </FieldError>
              </Field>
              <Button
                type="submit"
                className="h-auto min-h-9 w-full whitespace-normal py-1.5 text-center"
              >
                Sign in
              </Button>
              <Button
                type="button"
                variant="outline"
                className="h-auto min-h-9 w-full whitespace-normal py-1.5 text-center"
              >
                Login with Google
              </Button>
              {loggedInAs === null ? null : (
                <output className="retro text-center text-xs">
                  Logged in as {loggedInAs}
                </output>
              )}
            </div>
            <div className="mt-4 text-center text-xs">
              Don&apos;t have an account?{" "}
              <a href="#" className="underline underline-offset-4">
                Sign up
              </a>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
