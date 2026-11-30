module.exports = {
  apps: [{
    name: 'poisonios',
    script: 'server.js',
    env: {
      PORT: 4500,
      NODE_ENV: 'production'
    },
    watch: false,
    restart_delay: 3000,
    max_restarts: 10
  }]
}
