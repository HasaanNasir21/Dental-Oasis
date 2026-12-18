/**
 * TreatmentSelect
 *
 * A multi-select treatment picker built as a custom checkbox-style dropdown.
 * Allows picking 1–N treatments from the APPOINTMENT_REASONS list.
 * When "Other" is selected, an inline text field appears so the user can
 * type a custom treatment name.
 *
 * Usage:
 *   <TreatmentSelect value={treatments} onChange={setTreatments} />
 *
 * The value is a string[] of treatment names (matching AppointmentReason values,
 * or a free-text string when the user typed a custom "Other" value).
 */

import React, { useEffect, useRef, useState } from 'react'
import { ChevronDown, X, Check } from 'lucide-react'
import { APPOINTMENT_REASONS, type AppointmentReason } from '../../types'

export interface TreatmentSelectProps {
  id?: string
  value: string[]
  onChange: (treatments: string[]) => void
  placeholder?: string
  disabled?: boolean
  className?: string
  'aria-label'?: string
}

const OTHER_LABEL = 'Other'

export default function TreatmentSelect({
  id,
  value,
  onChange,
  placeholder = 'Select treatment(s)…',
  disabled = false,
  className = '',
}: TreatmentSelectProps) {
  const [open, setOpen] = useState(false)
  const [customText, setCustomText] = useState('')
  const containerRef = useRef<HTMLDivElement>(null)
  const customInputRef = useRef<HTMLInputElement>(null)

  // Derive whether "Other" is in the value list (or a custom string is present
  // that is not a standard reason — which means user typed their own).
  const standardReasons = new Set<string>(APPOINTMENT_REASONS)

  // The "Other" slot in value[] is represented as the literal "Other" before
  // the user types anything, or replaced with the custom string once confirmed.
  // We detect "customOther" as any value entry that is NOT in APPOINTMENT_REASONS
  // (or is literally "Other", which the user hasn't replaced yet).
  const otherSelected = value.some(
    (v) => v === OTHER_LABEL || !standardReasons.has(v)
  )

  // Sync local text state with the value passed in (e.g. when saved data loads
  // into the form after mount, or when the selection is cleared).
  useEffect(() => {
    const existing = value.find((v) => v === OTHER_LABEL || !standardReasons.has(v))
    if (existing && existing !== OTHER_LABEL) {
      setCustomText(existing)
    } else if (!existing) {
      setCustomText('')
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value])

  // Auto-focus custom input when "Other" is selected.
  useEffect(() => {
    if (otherSelected && open) {
      setTimeout(() => customInputRef.current?.focus(), 50)
    }
  }, [otherSelected, open])

  // Close on outside click
  useEffect(() => {
    if (!open) return
    const handler = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [open])

  // Close on Escape
  useEffect(() => {
    if (!open) return
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('keydown', handler)
    return () => document.removeEventListener('keydown', handler)
  }, [open])

  const toggle = (treatment: AppointmentReason) => {
    if (treatment === OTHER_LABEL) {
      if (otherSelected) {
        // Deselect: remove whatever custom/Other value is in the list.
        onChange(value.filter((v) => v !== OTHER_LABEL && standardReasons.has(v)))
        setCustomText('')
      } else {
        // Select "Other": add placeholder; user will replace it by typing.
        onChange([...value, OTHER_LABEL])
        setCustomText('')
      }
      return
    }
    if (value.includes(treatment)) {
      onChange(value.filter((t) => t !== treatment))
    } else {
      onChange([...value, treatment])
    }
  }

  const remove = (treatment: string, e: React.MouseEvent) => {
    e.stopPropagation()
    if (treatment === OTHER_LABEL || !standardReasons.has(treatment)) {
      onChange(value.filter((v) => v !== OTHER_LABEL && standardReasons.has(v)))
      setCustomText('')
    } else {
      onChange(value.filter((t) => t !== treatment))
    }
  }

  // Called as the user types in the custom-other input.
  const handleCustomChange = (text: string) => {
    setCustomText(text)
    // Replace the "Other" placeholder (or previous custom value) in the list.
    const withoutCustom = value.filter((v) => v !== OTHER_LABEL && standardReasons.has(v))
    if (text.trim()) {
      onChange([...withoutCustom, text])
    } else {
      // Keep "Other" as placeholder until user types something.
      onChange([...withoutCustom, OTHER_LABEL])
    }
  }

  // Label shown in chips for display.
  const displayLabel = (t: string) => {
    if (t === OTHER_LABEL) return 'Other (not set)'
    return t
  }

  return (
    <div ref={containerRef} className={`relative ${className}`} id={id}>
      {/* Trigger */}
      <button
        type="button"
        onClick={() => !disabled && setOpen((o) => !o)}
        disabled={disabled}
        className={`
          input text-sm w-full text-left flex items-center gap-2 min-h-[2.5rem] h-auto py-2
          ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
        `}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label="Select treatments"
      >
        <span className="flex-1 flex flex-wrap gap-1.5 min-w-0">
          {value.length === 0 ? (
            <span className="text-gray-500">{placeholder}</span>
          ) : (
            value.map((t) => (
              <span
                key={t}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-primary-500/20 text-primary-200 text-xs font-medium"
              >
                {displayLabel(t)}
                <button
                  type="button"
                  onClick={(e) => remove(t, e)}
                  className="text-primary-300 hover:text-white transition-colors ml-0.5"
                  aria-label={`Remove ${t}`}
                  tabIndex={-1}
                >
                  <X size={11} />
                </button>
              </span>
            ))
          )}
        </span>
        <ChevronDown
          size={14}
          className={`text-gray-400 flex-shrink-0 transition-transform ${open ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </button>

      {/* Dropdown */}
      {open && (
        <div
          role="listbox"
          aria-multiselectable="true"
          aria-label="Treatment options"
          className="
            absolute z-50 mt-1 w-full bg-dark-700 border border-dark-500
            rounded-xl shadow-xl overflow-y-auto max-h-72
          "
        >
          {APPOINTMENT_REASONS.map((treatment) => {
            const isOther = treatment === OTHER_LABEL
            // "Other" is selected if otherSelected; other treatments check normally.
            const selected = isOther ? otherSelected : value.includes(treatment)

            return (
              <React.Fragment key={treatment}>
                <button
                  type="button"
                  role="option"
                  aria-selected={selected}
                  onClick={() => toggle(treatment)}
                  className={`
                    w-full text-left px-3 py-2 text-sm flex items-center gap-2.5
                    transition-colors
                    ${selected
                      ? 'bg-primary-500/15 text-primary-200'
                      : 'text-gray-300 hover:bg-dark-600 hover:text-white'
                    }
                  `}
                >
                  <span
                    className={`
                      w-4 h-4 rounded border flex-shrink-0 flex items-center justify-center
                      transition-colors
                      ${selected
                        ? 'bg-primary-500 border-primary-500'
                        : 'border-dark-400 bg-transparent'
                      }
                    `}
                    aria-hidden="true"
                  >
                    {selected && <Check size={10} strokeWidth={3} className="text-white" />}
                  </span>
                  {treatment}
                </button>

                {/* Inline custom text field — only shown below "Other" when it's selected */}
                {isOther && otherSelected && (
                  <div
                    className="px-3 pb-2 pt-1 bg-primary-500/10"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <input
                      ref={customInputRef}
                      type="text"
                      className="input text-sm w-full"
                      placeholder="Describe the treatment…"
                      value={customText}
                      onChange={(e) => handleCustomChange(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault()
                          if (customText.trim()) setOpen(false)
                        }
                        // Prevent closing dropdown on Escape while typing
                        if (e.key === 'Escape') e.stopPropagation()
                      }}
                      aria-label="Custom treatment name"
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      Type a treatment name, then press Enter or click outside to confirm.
                    </p>
                  </div>
                )}
              </React.Fragment>
            )
          })}
        </div>
      )}
    </div>
  )
}
