export function Features() {
  const features = [
    {
      icon: '🤖',
      title: 'AI-Generated',
      description: 'Create powerful apps using natural language with our v0 AI integration.',
    },
    {
      icon: '🔗',
      title: 'Base Network',
      description: 'Built on Base for fast, low-cost transactions and seamless wallet integration.',
    },
    {
      icon: '📱',
      title: 'Multi-Platform',
      description: 'Deploy to Farcaster, Telegram, Web, and Progressive Web Apps.',
    },
    {
      icon: '💎',
      title: 'NFT Ownership',
      description: 'Each app is an NFT that grants permanent access and ownership rights.',
    },
    {
      icon: '⚡',
      title: 'Instant Deploy',
      description: 'Deploy your generated apps instantly to multiple platforms with one click.',
    },
    {
      icon: '🛡️',
      title: 'Secure by Design',
      description: 'Built with security-first architecture and audited smart contracts.',
    },
  ]

  return (
    <section className="container-full py-16 lg:py-24">
      <div className="text-center mb-12">
        <h2 className="text-3xl sm:text-4xl font-bold text-foreground mb-4">
          Why Choose Our Platform?
        </h2>
        <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
          The most advanced platform for creating and deploying AI-generated mini applications on Base.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {features.map((feature, index) => (
          <div 
            key={index}
            className="bg-card text-card-foreground border border-border rounded-lg p-6 hover:shadow-lg hover:border-primary/50 transition-all duration-200 group"
          >
            <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mb-4 group-hover:bg-primary/20 transition-colors">
              <span className="text-2xl">{feature.icon}</span>
            </div>
            <h3 className="text-xl font-semibold mb-2 text-foreground">
              {feature.title}
            </h3>
            <p className="text-muted-foreground">
              {feature.description}
            </p>
          </div>
        ))}
      </div>
    </section>
  )
}
