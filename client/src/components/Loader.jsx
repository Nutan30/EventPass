const Loader = ({ message = 'Loading...' }) => (
  <div className="flex flex-col items-center justify-center min-h-[200px] gap-2">
    <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
    <span className="text-gray-500">{message}</span>
  </div>
);

export default Loader;