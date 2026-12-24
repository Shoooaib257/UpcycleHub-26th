import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { profileInput, type Me } from "@shared/api";
import Field from "@/components/Field";
import { LoadError, Loading } from "@/components/states";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/context/auth";
import { useMe } from "@/hooks/use-me";
import { useTitle } from "@/hooks/use-title";
import { toast } from "@/hooks/use-toast";
import { api } from "@/lib/api";

export default function Settings() {
  useTitle("Settings");
  const { data, error, refetch } = useMe();
  if (error && !data) return <div className="page py-10"><LoadError error={error} retry={refetch} /></div>;
  return data ? <Form me={data} /> : <Loading />;
}

function Form({ me }: { me: Me }) {
  const { signOut } = useAuth();
  const client = useQueryClient();
  const [values, setValues] = useState({ name: me.name, location: me.location, bio: me.bio });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const failed = (failure: Error) => toast({ title: "That did not work", description: failure.message, variant: "destructive" });

  const save = useMutation({
    mutationFn: (body: unknown) => api("/me", { method: "PATCH", body }),
    onSuccess: async () => {
      await Promise.all([["me"], ["member"], ["product"]].map((queryKey) => client.invalidateQueries({ queryKey })));
      toast({ title: "Profile saved" });
    },
    onError: failed,
  });
  const remove = useMutation({ mutationFn: () => api("/me", { method: "DELETE" }), onSuccess: signOut, onError: failed });

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const result = profileInput.safeParse(values);
    setErrors(result.success ? {} : Object.fromEntries(result.error.issues.map((i) => [String(i.path[0]), i.message])));
    if (result.success) save.mutate(result.data);
  }
  const text = (key: keyof typeof values) => ({
    value: values[key], onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setValues({ ...values, [key]: e.target.value }),
  });

  return (
    <div className="page py-10">
      <div className="mx-auto max-w-2xl">
        <h1 className="text-4xl">Settings</h1>
        <form noValidate onSubmit={submit} className="panel mt-8 grid gap-6 p-6">
          <Field id="name" label="Name" hint="Shown on your listings and in chats" error={errors.name}>{(props) => <Input {...props} {...text("name")} maxLength={60} autoComplete="name" />}</Field>
          <Field id="location" label="City and state" hint="Filled in for you on new listings" error={errors.location}>{(props) => <Input {...props} {...text("location")} maxLength={100} />}</Field>
          <Field id="bio" label="About you" hint="What you make, and what from" error={errors.bio}>{(props) => <Textarea {...props} {...text("bio")} rows={4} maxLength={500} />}</Field>
          <Button type="submit" className="justify-self-end" disabled={save.isPending}>{save.isPending ? "Saving" : "Save profile"}</Button>
        </form>

        <section className="mt-10">
          <h2 className="text-xl">Delete account</h2>
          <p className="mt-2 text-muted-foreground">This removes your profile, listings, photos, saved items and every chat you are part of. It cannot be undone.</p>
          <AlertDialog>
            <AlertDialogTrigger asChild><Button variant="outline" className="mt-4 text-destructive hover:text-destructive" disabled={remove.isPending}>Delete my account</Button></AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete your account?</AlertDialogTitle>
                <AlertDialogDescription>Your listings disappear at once, and the people you chatted with lose those chats too.</AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Keep my account</AlertDialogCancel>
                <AlertDialogAction className={buttonVariants({ variant: "destructive" })} onClick={() => remove.mutate()}>Delete everything</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </section>
      </div>
    </div>
  );
}
