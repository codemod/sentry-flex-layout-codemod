import styled from 'styled-components';import { Flex } from '@sentry/scraps/layout';






function Layout() {
  return (
    <Flex direction="row" justify="space-between" align="start" gap="16px">
      <Flex direction="column" align="stretch" wrap="wrap">
        <span>Item 1</span>
        <span>Item 2</span>
      </Flex>
      <span>Sidebar</span>
    </Flex>
  );
}
