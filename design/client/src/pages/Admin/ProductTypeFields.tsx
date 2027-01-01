import { useState } from "react";
import { useRoute, useLocation } from "wouter";
import { ChevronLeft, Plus, Edit, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import AdminLayout from "@/components/AdminLayout";
import { toast } from "sonner";

interface Field {
  id: string;
  fieldName: string;
  fieldLabel: string;
  fieldType: string;
  required: boolean;
  options?: string[];
}

export default function AdminProductTypeFields() {
  const [match, params] = useRoute("/admin/product-types/:id/fields");
  const [, setLocation] = useLocation();
  const typeId = params?.id;

  const [fields, setFields] = useState<Field[]>([
    {
      id: "1",
      fieldName: "brand",
      fieldLabel: "Brand",
      fieldType: "text",
      required: true,
    },
    {
      id: "2",
      fieldName: "warranty",
      fieldLabel: "Warranty (months)",
      fieldType: "number",
      required: false,
    },
  ]);

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState<Partial<Field>>({
    fieldName: "",
    fieldLabel: "",
    fieldType: "text",
    required: false,
    options: [],
  });

  const fieldTypes = [
    { value: "text", label: "Text" },
    { value: "number", label: "Number" },
    { value: "textarea", label: "Text Area" },
    { value: "select", label: "Dropdown" },
    { value: "multiselect", label: "Multi-select" },
    { value: "checkbox", label: "Checkbox" },
    { value: "date", label: "Date" },
    { value: "color", label: "Color Picker" },
    { value: "image", label: "Image" },
  ];

  const handleAddField = () => {
    if (!formData.fieldName || !formData.fieldLabel) {
      toast.error("Field name and label are required");
      return;
    }

    if (editingId) {
      setFields((prev) =>
        prev.map((f) =>
          f.id === editingId ? { ...f, ...formData } : f
        )
      );
      toast.success("Field updated");
    } else {
      setFields((prev) => [
        ...prev,
        {
          id: Date.now().toString(),
          fieldName: formData.fieldName || "",
          fieldLabel: formData.fieldLabel || "",
          fieldType: formData.fieldType || "text",
          required: formData.required || false,
          options: formData.options,
        },
      ]);
      toast.success("Field added");
    }

    setFormData({
      fieldName: "",
      fieldLabel: "",
      fieldType: "text",
      required: false,
      options: [],
    });
    setEditingId(null);
    setShowForm(false);
  };

  const handleEdit = (field: Field) => {
    setFormData(field);
    setEditingId(field.id);
    setShowForm(true);
  };

  const handleDelete = (id: string) => {
    setFields((prev) => prev.filter((f) => f.id !== id));
    toast.success("Field deleted");
  };

  return (
    <AdminLayout>
      <div className="space-y-5 md:space-y-6">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="default"
            onClick={() => setLocation("/admin/product-types")}
            className="text-stone-600 hover:text-stone-900 min-h-11 shrink-0"
          >
            <ChevronLeft className="h-4 w-4 mr-2" />
            Back
          </Button>
          <div className="min-w-0">
            <h1 className="text-2xl md:text-3xl font-bold text-stone-900">Product Type Fields</h1>
            <p className="text-sm md:text-base text-stone-600">Manage custom fields for this product type</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 md:gap-6">
          <div className="lg:col-span-1">
            <div className="bg-white rounded-lg p-4 md:p-6 border border-stone-200 space-y-4">
              <h2 className="text-lg font-bold text-stone-900">
                {editingId ? "Edit Field" : "Add New Field"}
              </h2>

              <div>
                <label className="block text-sm font-semibold text-stone-700 mb-2">
                  Field Name *
                </label>
                <input
                  type="text"
                  value={formData.fieldName || ""}
                  onChange={(e) =>
                    setFormData({ ...formData, fieldName: e.target.value })
                  }
                  className="w-full min-h-11 bg-stone-100 text-stone-900 rounded-lg px-4 py-2.5 text-base focus:outline-none focus:ring-2 focus:ring-orange-500 border border-stone-300"
                  placeholder="e.g., brand, warranty"
                />
                <p className="text-xs text-stone-500 mt-1">
                  Used in database (no spaces)
                </p>
              </div>

              <div>
                <label className="block text-sm font-semibold text-stone-700 mb-2">
                  Display Label *
                </label>
                <input
                  type="text"
                  value={formData.fieldLabel || ""}
                  onChange={(e) =>
                    setFormData({ ...formData, fieldLabel: e.target.value })
                  }
                  className="w-full min-h-11 bg-stone-100 text-stone-900 rounded-lg px-4 py-2.5 text-base focus:outline-none focus:ring-2 focus:ring-orange-500 border border-stone-300"
                  placeholder="e.g., Brand Name"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-stone-700 mb-2">
                  Field Type
                </label>
                <select
                  value={formData.fieldType || "text"}
                  onChange={(e) =>
                    setFormData({ ...formData, fieldType: e.target.value })
                  }
                  className="w-full min-h-11 bg-stone-100 text-stone-900 rounded-lg px-4 py-2.5 text-base focus:outline-none focus:ring-2 focus:ring-orange-500 border border-stone-300"
                >
                  {fieldTypes.map((type) => (
                    <option key={type.value} value={type.value}>
                      {type.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-3 min-h-11">
                <input
                  type="checkbox"
                  id="required"
                  checked={formData.required || false}
                  onChange={(e) =>
                    setFormData({ ...formData, required: e.target.checked })
                  }
                  className="w-5 h-5 rounded bg-stone-100 border border-stone-300 cursor-pointer"
                />
                <label htmlFor="required" className="text-sm font-medium text-stone-700 cursor-pointer">
                  Required Field
                </label>
              </div>

              <div className="flex flex-col sm:flex-row gap-2">
                <Button
                  onClick={handleAddField}
                  className="flex-1 min-h-11 bg-orange-600 hover:bg-orange-700 text-white"
                >
                  {editingId ? "Update Field" : "Add Field"}
                </Button>
                {editingId && (
                  <Button
                    onClick={() => {
                      setEditingId(null);
                      setFormData({
                        fieldName: "",
                        fieldLabel: "",
                        fieldType: "text",
                        required: false,
                      });
                    }}
                    variant="outline"
                    className="flex-1 min-h-11 bg-stone-100 hover:bg-stone-200 border-stone-300 text-stone-900"
                  >
                    Cancel
                  </Button>
                )}
              </div>
            </div>
          </div>

          <div className="lg:col-span-2 space-y-3">
            <div className="md:hidden space-y-3">
              {fields.map((field) => (
                <article
                  key={field.id}
                  className="rounded-xl border border-stone-200 bg-white p-4 space-y-3"
                >
                  <div>
                    <p className="text-stone-900 font-semibold">{field.fieldLabel}</p>
                    <p className="text-stone-600 font-mono text-xs mt-0.5">
                      {field.fieldName}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2 text-xs">
                    <span className="bg-stone-100 text-stone-700 px-2.5 py-1 rounded-full">
                      {fieldTypes.find((t) => t.value === field.fieldType)?.label}
                    </span>
                    <span className={field.required ? "text-orange-700" : "text-stone-500"}>
                      {field.required ? "Required" : "Optional"}
                    </span>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      className="min-h-11 min-w-11 p-0 bg-stone-100 hover:bg-stone-200 border-stone-300 text-stone-700"
                      aria-label={`Edit ${field.fieldLabel}`}
                      onClick={() => handleEdit(field)}
                    >
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="outline"
                      className="min-h-11 min-w-11 p-0 bg-red-600 hover:bg-red-700 border-red-700 text-white"
                      aria-label={`Delete ${field.fieldLabel}`}
                      onClick={() => handleDelete(field.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </article>
              ))}
            </div>

            <div className="hidden md:block bg-white rounded-lg border border-stone-200 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-stone-100 border-b border-stone-300">
                    <tr>
                      <th className="px-4 lg:px-6 py-3 text-left text-sm font-semibold text-stone-700">
                        Field Name
                      </th>
                      <th className="px-4 lg:px-6 py-3 text-left text-sm font-semibold text-stone-700">
                        Label
                      </th>
                      <th className="px-4 lg:px-6 py-3 text-left text-sm font-semibold text-stone-700">
                        Type
                      </th>
                      <th className="px-4 lg:px-6 py-3 text-left text-sm font-semibold text-stone-700">
                        Required
                      </th>
                      <th className="px-4 lg:px-6 py-3 text-right text-sm font-semibold text-stone-700">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-200">
                    {fields.map((field) => (
                      <tr key={field.id} className="hover:bg-stone-50">
                        <td className="px-4 lg:px-6 py-4 text-stone-900 font-mono text-sm">
                          {field.fieldName}
                        </td>
                        <td className="px-4 lg:px-6 py-4 text-stone-700">
                          {field.fieldLabel}
                        </td>
                        <td className="px-4 lg:px-6 py-4">
                          <span className="bg-stone-100 text-stone-700 px-3 py-1 rounded-full text-sm">
                            {fieldTypes.find((t) => t.value === field.fieldType)
                              ?.label}
                          </span>
                        </td>
                        <td className="px-4 lg:px-6 py-4">
                          {field.required ? (
                            <span className="text-orange-700 text-sm">Yes</span>
                          ) : (
                            <span className="text-stone-500 text-sm">No</span>
                          )}
                        </td>
                        <td className="px-4 lg:px-6 py-4 text-right">
                          <div className="flex justify-end gap-2">
                            <Button
                              variant="outline"
                              className="min-h-11 min-w-11 p-0 bg-stone-100 hover:bg-stone-200 border-stone-300 text-stone-700"
                              aria-label={`Edit ${field.fieldLabel}`}
                              onClick={() => handleEdit(field)}
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="outline"
                              className="min-h-11 min-w-11 p-0 bg-red-600 hover:bg-red-700 border-red-700 text-white"
                              aria-label={`Delete ${field.fieldLabel}`}
                              onClick={() => handleDelete(field.id)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
