import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";

const plans = [
  { name: "Free", credits: "150/day", price: "$0" },
  { name: "Pro", credits: "5,000/mo", price: "$19" },
  { name: "Premium", credits: "20,000/mo", price: "$59" },
];

export default function BillingPage() {
  return (
    <section>
      <PageHeader
        title="Billing"
        description="Freemium-ready pricing scaffold and credit-based upgrade flow."
      />
      <div className="grid gap-4 md:grid-cols-3">
        {plans.map((plan) => (
          <Card key={plan.name}>
            <p className="text-sm text-gray-400">{plan.name}</p>
            <p className="mt-2 text-3xl font-semibold text-white">{plan.price}</p>
            <p className="mt-1 text-sm text-gray-300">{plan.credits}</p>
            <Button className="mt-4 w-full" variant="ghost">
              Select plan
            </Button>
          </Card>
        ))}
      </div>
    </section>
  );
}
