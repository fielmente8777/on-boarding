import React from "react";
import { propertySections } from "../../constats/formInput";
import CountryCodePicker from "./CountryCodePicker";
import { CheckIcon } from "../ui/icons";

const inputClass = (hasError) =>
  `w-full rounded-lg border bg-white px-3.5 py-3 text-sm text-gray-800 outline-none transition placeholder:text-gray-400 hover:border-gray-300 focus:ring-4 ${
    hasError
      ? "border-red-400 bg-red-50/30 focus:border-red-500 focus:ring-red-100"
      : "border-gray-200 focus:border-[#152547] focus:ring-[#152547]/10"
  }`;

const PropertyDetails = ({
  formData,
  handleChange,
  errors = {},
  autofilled = new Set(),
}) => {
  const values = formData.propertyDetails || {};

  const renderField = (field) => {
    const value = values[field.key] ?? "";
    const error = errors[field.key];
    const onChange = (e) =>
      handleChange("propertyDetails", field.key, e.target.value);

    let control;
    if (field.type === "textarea") {
      control = (
        <textarea
          id={field.key}
          rows={4}
          value={value}
          placeholder={field.placeholder}
          onChange={onChange}
          className={inputClass(error)}
        />
      );
    } else if (field.key === "hotelPhone") {
      control = (
        <div className="flex gap-2">
          <CountryCodePicker
            code={values.hotelPhoneCode}
            iso3={values.hotelPhoneIso}
            onChange={(c) => {
              handleChange("propertyDetails", "hotelPhoneCode", c.code);
              handleChange("propertyDetails", "hotelPhoneIso", c.iso3);
            }}
          />
          <input
            id={field.key}
            type="tel"
            inputMode="numeric"
            autoComplete="tel-national"
            value={value}
            placeholder={field.placeholder}
            onChange={(e) =>
              handleChange(
                "propertyDetails",
                field.key,
                e.target.value.replace(/[^\d ]/g, ""),
              )
            }
            className={inputClass(error)}
          />
        </div>
      );
    } else if (field.type === "select") {
      control = (
        <select
          id={field.key}
          value={value}
          onChange={onChange}
          className={inputClass(error)}
        >
          <option value="">Select</option>
          {field.options.map((opt) => (
            <option key={opt} value={opt}>
              {field.optionLabel ? field.optionLabel(opt) : opt}
            </option>
          ))}
        </select>
      );
    } else {
      control = (
        <input
          id={field.key}
          type={field.type}
          step={field.step}
          value={value}
          placeholder={field.placeholder}
          onChange={onChange}
          className={inputClass(error)}
        />
      );
    }

    return (
      <div
        key={field.key}
        className={`flex flex-col gap-1.5 ${field.full ? "sm:col-span-2" : ""}`}
      >
        <label
          htmlFor={field.key}
          className="flex items-center text-sm font-medium text-gray-700"
        >
          {field.label}
          {field.required && <span className="ml-0.5 text-[#fc5f07]">*</span>}
          {autofilled.has(field.key) && (
            <span className="ml-2 inline-flex items-center gap-1 rounded-full bg-green-50 px-2 py-0.5 text-[10px] font-semibold text-green-700 ring-1 ring-green-200">
              <CheckIcon className="size-2.5" />
              From Google
            </span>
          )}
        </label>
        {control}
        {error && <p className="text-xs font-medium text-red-500">{error}</p>}
      </div>
    );
  };

  return (
    <div className="space-y-10">
      {propertySections.map((section, index) => (
        <section
          key={section.title}
          id={`section-${section.title}`}
          className="scroll-mt-24"
        >
          <div className="mb-5 flex items-end justify-between gap-4 border-b border-gray-100 pb-3">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#fc5f07]">
                {String(index + 1).padStart(2, "0")}
              </p>
              <h3 className="mt-1 text-lg font-bold text-[#152547]">
                {section.title}
              </h3>
              {section.description && (
                <p className="mt-0.5 text-sm text-gray-500">
                  {section.description}
                </p>
              )}
            </div>
            {section.optional && (
              <span className="shrink-0 rounded-full bg-gray-100 px-2.5 py-0.5 text-xs text-gray-500">
                Optional
              </span>
            )}
          </div>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            {section.fields.map(renderField)}
          </div>
        </section>
      ))}
    </div>
  );
};

export default PropertyDetails;
