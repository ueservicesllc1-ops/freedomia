import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";

export default function SettingsPage() {
  return (
    <section>
      <PageHeader
        title="Settings"
        description="Workspace preferences and project-level defaults."
        action={<Badge>Config ready</Badge>}
      />
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <p className="text-sm font-medium text-white">Default model strategy</p>
          <p className="mt-2 text-sm text-gray-300">
            Placeholder for routing preferences and model policies.
          </p>
        </Card>
        <Card>
          <p className="text-sm font-medium text-white">Notifications</p>
          <p className="mt-2 text-sm text-gray-300">
            Placeholder for product alerts, usage limits and billing notices.
          </p>
        </Card>
      </div>
    </section>
  );
}
