import { getRequestConfig } from 'next-intl/server';

export default getRequestConfig(async () => {
  // 这里只支持中文，简化配置
  const locale = 'zh-CN';

  return {
    locale,
    messages: (await import(`../../messages/${locale}.json`)).default
  };
});