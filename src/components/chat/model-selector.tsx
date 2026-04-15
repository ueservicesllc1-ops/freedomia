"use client";

import { mockModels } from "@/mocks/chat";

type ModelSelectorProps = {
  value: string;
  onChange: (modelId: string) => void;
};

export function ModelSelector({ value, onChange }: ModelSelectorProps) {
  return (
    <label className="flex items-center gap-2 text-xs font-medium text-gray-400">
      Model
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-8 min-w-46 rounded-lg border border-border bg-surface px-2.5 text-xs text-gray-200 outline-none transition-[border-color,box-shadow] focus:border-indigo-400/35 focus:ring-2 focus:ring-indigo-400/20"
      >
        {mockModels.map((model) => (
          <option key={model.id} value={model.id}>
            {model.name}
          </option>
        ))}
      </select>
    </label>
  );
}
