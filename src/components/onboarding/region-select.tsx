"use client";

import { useMemo } from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { PROVINCES } from "@/lib/data/provinces";
import { Label } from "@/components/ui/label";

export function RegionSelect({
  province,
  city,
  onProvinceChange,
  onCityChange,
}: {
  province: string | undefined;
  city: string | undefined;
  onProvinceChange: (v: string) => void;
  onCityChange: (v: string) => void;
}) {
  const cities = useMemo(
    () => PROVINCES.find((p) => p.name === province)?.cities ?? [],
    [province],
  );

  return (
    <div className="grid gap-4">
      <div className="grid gap-2">
        <Label htmlFor="province">省 / 地区</Label>
        <Select
          value={province}
          onValueChange={(v) => {
            onProvinceChange(v);
            // Reset city when province changes.
            onCityChange("");
          }}
        >
          <SelectTrigger id="province">
            <SelectValue placeholder="选择省或地区" />
          </SelectTrigger>
          <SelectContent className="max-h-72">
            {PROVINCES.map((p) => (
              <SelectItem key={p.name} value={p.name}>
                {p.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {cities.length > 1 ? (
        <div className="grid gap-2">
          <Label htmlFor="city">城市(可选)</Label>
          <Select
            value={city || ""}
            onValueChange={(v) => onCityChange(v)}
          >
            <SelectTrigger id="city">
              <SelectValue placeholder="选择城市" />
            </SelectTrigger>
            <SelectContent className="max-h-72">
              {cities.map((c) => (
                <SelectItem key={c} value={c}>
                  {c}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      ) : null}
    </div>
  );
}
