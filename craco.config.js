const webpack = require('webpack');

module.exports = {
  webpack: {
    configure: (webpackConfig, { env, paths }) => {
      // Production optimizations
      if (env === 'production') {
        // Enhance optimization settings
        webpackConfig.optimization = {
          ...webpackConfig.optimization,
          minimize: true,
          usedExports: true,
          sideEffects: false,
        };

        // Add plugins for production optimization
        webpackConfig.plugins.push(
          new webpack.DefinePlugin({
            'process.env.NODE_ENV': JSON.stringify('production'),
            __DEV__: false,
          })
        );

        // Remove source maps in production for smaller size
        webpackConfig.devtool = false;
        
        // Optimize chunks for better compression
        webpackConfig.optimization.splitChunks = {
          chunks: 'all',
          minSize: 20000,
          maxSize: 244000,
          cacheGroups: {
            default: false,
            vendors: false,
            vendor: {
              test: /[\\/]node_modules[\\/]/,
              name: 'vendors',
              chunks: 'all',
              priority: 20,
            },
            common: {
              name: 'common',
              minChunks: 2,
              chunks: 'all',
              priority: 10,
              reuseExistingChunk: true,
            },
          },
        };

        // Additional performance optimizations
        webpackConfig.resolve.modules = ['node_modules'];
        webpackConfig.resolve.symlinks = false;
      }

      return webpackConfig;
    },
  },
}; 