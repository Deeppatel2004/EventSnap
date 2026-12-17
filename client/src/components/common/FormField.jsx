function FormField({ label, id, ...inputProps }) {
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-primary">
        {label}
      </label>
      <input
        id={id}
        className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-gray-900 focus:border-secondary focus:outline-none focus:ring-2 focus:ring-accent"
        {...inputProps}
      />
    </div>
  );
}

export default FormField;