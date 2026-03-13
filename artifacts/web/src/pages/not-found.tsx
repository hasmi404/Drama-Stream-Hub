import { Link } from "wouter";
import { Layout } from "@/components/layout";
import { Button } from "@/components/ui-elements";
import { AlertCircle } from "lucide-react";

export default function NotFound() {
  return (
    <Layout>
      <div className="flex flex-col items-center justify-center min-h-[70vh] text-center px-4">
        <AlertCircle className="w-16 h-16 text-white/20 mb-6" />
        <h1 className="text-6xl font-display font-black mb-4">404</h1>
        <p className="text-xl text-white/50 mb-8 max-w-md">
          The page you are looking for doesn't exist or has been moved.
        </p>
        <Link href="/">
          <Button size="lg" className="rounded-full">Return Home</Button>
        </Link>
      </div>
    </Layout>
  );
}
