interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline'
  size?: 'sm' | 'md' | 'lg'
  children: React.ReactNode
}
const vs: Record<string, string> = {
  primary: 'bg-primary text-white shadow-lg shadow-primary/20 hover:shadow-xl',
  secondary: 'bg-secondary text-white hover:bg-ocean-light shadow-lg shadow-secondary/20',
  outline: 'border-2 border-primary/20 text-primary hover:bg-primary hover:text-white hover:border-primary',
}
const ss: Record<string, string> = { sm: 'px-4 py-2 text-sm', md: 'px-6 py-2.5 text-sm', lg: 'px-8 py-3.5 text-base' }
export default function Button({ variant = 'primary', size = 'md', className = '', children, ...props }: ButtonProps) {
  return (
    <button className={`inline-flex items-center justify-center font-semibold rounded-xl transition-all duration-300 hover:-translate-y-0.5 focus:outline-none focus:ring-2 focus:ring-secondary/50 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed ${vs[variant]} ${ss[size]} ${className}`} {...props}>
      {children}
    </button>
  )
}
