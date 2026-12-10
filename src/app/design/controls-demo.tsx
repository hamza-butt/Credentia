"use client";

import { Download, Ellipsis, Share2, Ban, Search } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { CertificateCard } from "@/components/features/certificate-card";
import { StatusBadge } from "@/components/features/status-badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

const types = [
  { value: "degree", label: "Degree" },
  { value: "certificate", label: "Certificate" },
  { value: "experience_letter", label: "Experience letter" },
  { value: "award", label: "Award" },
  { value: "other", label: "Other" },
];

export function ControlsDemo() {
  const [duration, setDuration] = useState(["2"]);
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-10">
      <Group title="Buttons">
        <div className="flex flex-wrap items-center gap-3">
          <Button size="lg">Issue document</Button>
          <Button size="lg" variant="outline">Edit</Button>
          <Button size="lg" variant="secondary">Cancel</Button>
          <Button size="lg" variant="ghost">Sign out</Button>
          <Button size="lg" variant="destructive">
            <Ban /> Revoke
          </Button>
          <Button variant="link" className="text-brand">How this works</Button>
          <Button size="lg" disabled>Issuing…</Button>
          <Tooltip>
            <TooltipTrigger render={<Button size="icon-lg" variant="outline" aria-label="Download copy" />}>
              <Download />
            </TooltipTrigger>
            <TooltipContent>Download copy · verifiable by its QR code</TooltipContent>
          </Tooltip>
        </div>
      </Group>

      <Group title="Form fields">
        <div className="grid max-w-xl gap-5 sm:grid-cols-2">
          <div className="grid content-start gap-2">
            <Label htmlFor="demo-email">Recipient email</Label>
            <Input id="demo-email" type="email" placeholder="e.g. anna.schmidt@gmail.demo" className="h-10" />
          </div>
          <div className="grid content-start gap-2">
            <Label htmlFor="demo-email-bad">Recipient email (error)</Label>
            <Input id="demo-email-bad" defaultValue="anna.schmidt@gmail" aria-invalid className="h-10" />
            <p className="text-sm text-not-genuine">Enter a full email address, like name@example.com.</p>
          </div>
          <div className="grid content-start gap-2">
            <Label>Type</Label>
            <Select items={types} defaultValue="degree">
              <SelectTrigger className="h-10 w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {types.map((t) => (
                  <SelectItem key={t.value} value={t.value}>
                    {t.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid content-start gap-2">
            <Label htmlFor="demo-search">Search</Label>
            <div className="relative">
              <Search aria-hidden className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate" />
              <Input id="demo-search" placeholder="Name, email or ID" className="h-10 pl-9" />
            </div>
          </div>
          <div className="grid gap-2 sm:col-span-2">
            <Label>How long the URL works</Label>
            <ToggleGroup
              value={duration}
              onValueChange={(v) => v.length && setDuration(v)}
              variant="outline"
              spacing={0}
              aria-label="How long the URL works"
            >
              {["1", "2", "7", "30"].map((d) => (
                <ToggleGroupItem key={d} value={d} className="h-10 px-4 data-pressed:bg-brand-tint data-pressed:text-brand">
                  {d === "1" ? "1 day" : `${d} days`}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </div>
          <label className="flex items-center gap-3 text-sm text-ink">
            <Checkbox defaultChecked /> Select document
          </label>
        </div>
      </Group>

      <Group title="Tabs, menu, dialog, toasts">
        <div className="flex flex-wrap items-start gap-6">
          <Tabs defaultValue="msc" className="max-w-full">
            <TabsList className="max-w-full justify-start overflow-x-auto">
              <TabsTrigger value="msc">MSc Software Engineering</TabsTrigger>
              <TabsTrigger value="letter">Experience letter</TabsTrigger>
            </TabsList>
            <TabsContent value="msc" className="pt-3 text-sm text-slate">First document</TabsContent>
            <TabsContent value="letter" className="pt-3 text-sm text-slate">Second document</TabsContent>
          </Tabs>

          <DropdownMenu>
            <DropdownMenuTrigger render={<Button variant="outline" size="icon-lg" aria-label="Row actions" />}>
              <Ellipsis />
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuItem>Open public check</DropdownMenuItem>
              <DropdownMenuItem variant="destructive">Revoke</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <Dialog>
            <DialogTrigger render={<Button size="lg" variant="outline" />}>Open confirmation dialog</DialogTrigger>
            <DialogContent className="gap-6 p-6 sm:max-w-lg">
              <DialogHeader>
                <DialogTitle className="text-lg font-semibold">Issue to</DialogTitle>
                <DialogDescription className="font-heading text-xl break-all text-ink">
                  anna.schmidt@gmail.demo
                </DialogDescription>
              </DialogHeader>
              <CertificateCard
                organisation="Politehnica University of Timișoara"
                title="MSc Software Engineering"
                holder="Anna Schmidt"
                issuedOn="2026-07-03T12:00:00Z"
                credentialId="CRED-UPT-MSC-2026-0087"
              />
              <DialogFooter className="-mx-6 -mb-6 p-4">
                <DialogClose render={<Button size="lg" variant="outline" />}>Edit</DialogClose>
                <DialogClose render={<Button size="lg" />}>Issue</DialogClose>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          <div className="flex flex-wrap gap-3">
            <Button size="lg" variant="outline" onClick={() => toast.success("URL copied")}>
              Success toast
            </Button>
            <Button
              size="lg"
              variant="outline"
              onClick={() => toast.error("The document could not be issued. Check the PDF and try again.")}
            >
              Error toast
            </Button>
          </div>
        </div>
      </Group>

      <Group title="Selectable certificate card">
        <SelectableCardDemo />
      </Group>
    </div>
  );
}

function SelectableCardDemo() {
  const [selected, setSelected] = useState(true);
  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      <CertificateCard
        organisation="Nova Software SRL"
        title="Experience letter, Junior Software Engineer"
        holder="Anna Schmidt"
        issuedOn="2026-09-30T12:00:00Z"
        credentialId="CRED-NOVA-EXP-2026-0007"
        selected={selected}
        corner={
          <Checkbox
            checked={selected}
            onCheckedChange={(v) => setSelected(v)}
            aria-label="Select Experience letter"
            className="size-5"
          />
        }
        footer={
          <>
            <StatusBadge status="verified" />
            <Tooltip>
              <TooltipTrigger
                render={<Button variant="ghost" size="icon-lg" className="ml-auto" aria-label="Download copy" />}
              >
                <Download className="text-slate" />
              </TooltipTrigger>
              <TooltipContent>Download copy · verifiable by its QR code</TooltipContent>
            </Tooltip>
            <Button size="lg">
              <Share2 /> Share
            </Button>
          </>
        }
      />
    </div>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-4">
      <h3 className="text-base font-semibold text-ink">{title}</h3>
      {children}
    </div>
  );
}
