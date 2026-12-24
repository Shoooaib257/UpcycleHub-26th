import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

type Option = { value: string; label: string };
type Props = { value: string; onChange: (value: string) => void; options: readonly (string | Option)[]; placeholder?: string; className?: string; id?: string };

/** The project's Select, for a plain list of options. Other props (aria-*) land on the trigger. */
export default function Choice({ value, onChange, options, placeholder, ...trigger }: Props & React.AriaAttributes) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger {...trigger}><SelectValue placeholder={placeholder} /></SelectTrigger>
      <SelectContent>
        {options.map((o) => (typeof o === "string" ? { value: o, label: o } : o)).map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
      </SelectContent>
    </Select>
  );
}
