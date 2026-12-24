import type { ReactNode } from "react";
import Rebuild from "@/components/Rebuild";
import { Button } from "@/components/ui/button";

export const Loading = () => (
  <div className="page flex flex-col items-center py-16 text-sm text-muted-foreground" role="status">
    <Rebuild interactive={false} every={900} className="w-32" />
    Loading
  </div>
);

export const Empty = ({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) => (
  <div className="panel flex flex-col items-center px-6 py-16 text-center">
    <h2 className="text-xl">{title}</h2>
    {children && <p className="mt-2 max-w-md text-muted-foreground">{children}</p>}
    {action && <div className="mt-6">{action}</div>}
  </div>
);

export const LoadError = ({ error, retry }: { error: Error; retry: () => void }) => (
  <Empty title="This did not load" action={<Button variant="outline" onClick={retry}>Try again</Button>}>{error.message}</Empty>
);
